import { NextRequest, NextResponse } from 'next/server';
import getDb from '@/lib/db';
import { requireAuth } from '@/lib/auth';
import { getTrustedClientIp } from '@/lib/client-ip';
import { PRIVATE_NO_STORE_HEADERS } from '@/lib/http-cache';

const MAX_BODY_BYTES = 16 * 1024;
const PER_CLIENT_RATE_LIMIT = 5;
const GLOBAL_RATE_LIMIT = 50;
const RATE_WINDOW_MS = 10 * 60 * 1000;
const MAX_RATE_LIMIT_ENTRIES = 10_000;
const MAX_NAME_LENGTH = 100;
const MAX_EMAIL_LENGTH = 254;
const MAX_SUBJECT_LENGTH = 200;
const MAX_MESSAGE_LENGTH = 5_000;

type RateLimitEntry = { count: number; windowStart: number };
type ContactFields = { name: string; email: string; subject: string; message: string };

const clientRateLimits = new Map<string, RateLimitEntry>();
let globalRateLimit: RateLimitEntry = { count: 0, windowStart: 0 };

function pruneClientRateLimits(now: number): void {
  if (clientRateLimits.size < MAX_RATE_LIMIT_ENTRIES) return;
  for (const [key, value] of clientRateLimits) {
    if (now - value.windowStart >= RATE_WINDOW_MS) {
      clientRateLimits.delete(key);
    }
  }
  if (clientRateLimits.size >= MAX_RATE_LIMIT_ENTRIES) {
    const oldestKey = clientRateLimits.keys().next().value;
    if (oldestKey !== undefined) clientRateLimits.delete(oldestKey);
  }
}

function checkRateLimitExceeded(trustedIp: string | null, now: number): number | null {
  if (now - globalRateLimit.windowStart < RATE_WINDOW_MS && globalRateLimit.count >= GLOBAL_RATE_LIMIT) {
    return Math.ceil((RATE_WINDOW_MS - (now - globalRateLimit.windowStart)) / 1000);
  }

  if (trustedIp) {
    const entry = clientRateLimits.get(trustedIp);
    if (entry && now - entry.windowStart < RATE_WINDOW_MS && entry.count >= PER_CLIENT_RATE_LIMIT) {
      return Math.ceil((RATE_WINDOW_MS - (now - entry.windowStart)) / 1000);
    }
  }

  return null;
}

function consumeValidSubmissionQuota(trustedIp: string | null, now: number): void {
  if (now - globalRateLimit.windowStart >= RATE_WINDOW_MS) {
    globalRateLimit = { count: 1, windowStart: now };
  } else {
    globalRateLimit.count += 1;
  }

  if (trustedIp) {
    pruneClientRateLimits(now);
    const entry = clientRateLimits.get(trustedIp);
    if (entry && now - entry.windowStart < RATE_WINDOW_MS) {
      entry.count += 1;
    } else {
      clientRateLimits.set(trustedIp, { count: 1, windowStart: now });
    }
  }
}

class RequestBodyError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

async function readJsonBody(request: NextRequest): Promise<unknown> {
  const contentLength = request.headers.get('content-length');
  if (contentLength && /^\d+$/.test(contentLength) && Number(contentLength) > MAX_BODY_BYTES) {
    throw new RequestBodyError(413, 'Request body is too large.');
  }
  if (!request.body) throw new RequestBodyError(400, 'Invalid JSON body.');

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > MAX_BODY_BYTES) {
        await reader.cancel();
        throw new RequestBodyError(413, 'Request body is too large.');
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const bytes = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  try {
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)) as unknown;
  } catch {
    throw new RequestBodyError(400, 'Invalid JSON body.');
  }
}

function validateContact(body: unknown): ContactFields | null {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
  const fields = body as Record<string, unknown>;
  if (
    typeof fields.name !== 'string' ||
    typeof fields.email !== 'string' ||
    typeof fields.message !== 'string' ||
    (fields.subject !== undefined && typeof fields.subject !== 'string')
  ) {
    return null;
  }

  const name = fields.name.trim();
  const email = fields.email.trim();
  const subject = typeof fields.subject === 'string' ? fields.subject.trim() : '';
  const message = fields.message.trim();
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (
    !name ||
    name.length > MAX_NAME_LENGTH ||
    !email ||
    email.length > MAX_EMAIL_LENGTH ||
    !emailPattern.test(email) ||
    subject.length > MAX_SUBJECT_LENGTH ||
    !message ||
    message.length > MAX_MESSAGE_LENGTH
  ) {
    return null;
  }
  return { name, email, subject, message };
}

export async function POST(request: NextRequest) {
  // Validate input BEFORE consuming rate-limit quota so malformed or invalid
  // submissions cannot exhaust legitimate submission quota.
  let contact: ContactFields | null;
  try {
    contact = validateContact(await readJsonBody(request));
  } catch (error) {
    if (error instanceof RequestBodyError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status, headers: PRIVATE_NO_STORE_HEADERS }
      );
    }
    return NextResponse.json(
      { error: 'Invalid request body.' },
      { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
    );
  }

  if (!contact) {
    return NextResponse.json(
      { error: 'Invalid contact fields.' },
      { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
    );
  }

  const now = Date.now();
  const trustedIp = getTrustedClientIp(request);
  const retryAfter = checkRateLimitExceeded(trustedIp, now);
  if (retryAfter !== null) {
    return NextResponse.json(
      { error: 'Too many requests. Please try again later.' },
      {
        status: 429,
        headers: {
          ...PRIVATE_NO_STORE_HEADERS,
          'Retry-After': String(retryAfter),
        },
      }
    );
  }

  try {
    const db = getDb();
    const result = db
      .prepare('INSERT INTO messages (name, email, subject, message) VALUES (?, ?, ?, ?)')
      .run(contact.name, contact.email, contact.subject, contact.message);

    consumeValidSubmissionQuota(trustedIp, now);
    return NextResponse.json(
      { success: true, id: result.lastInsertRowid },
      { headers: PRIVATE_NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error('Contact API Error:', error);
    return NextResponse.json(
      { error: 'Failed to process message' },
      { status: 500, headers: PRIVATE_NO_STORE_HEADERS }
    );
  }
}

export async function GET(request: NextRequest) {
  const auth = requireAuth(request);
  if (!auth) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: PRIVATE_NO_STORE_HEADERS });
  }

  const db = getDb();
  const messages = db
    .prepare(
      'SELECT id, name, email, subject, message, COALESCE(is_read, 0) as is_read, created_at FROM messages ORDER BY created_at DESC'
    )
    .all();
  return NextResponse.json(messages, { headers: PRIVATE_NO_STORE_HEADERS });
}

export async function PATCH(request: NextRequest) {
  const auth = requireAuth(request);
  if (!auth) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: PRIVATE_NO_STORE_HEADERS });
  }

  let body: Record<string, unknown>;
  try {
    const parsed = await request.json();
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return NextResponse.json(
        { error: 'Invalid JSON body' },
        { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
      );
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON body' },
      { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
    );
  }

  const db = getDb();
  if (body.markAllRead === true) {
    db.prepare('UPDATE messages SET is_read = 1').run();
    return NextResponse.json({ success: true }, { headers: PRIVATE_NO_STORE_HEADERS });
  }

  const id = Number(body.id);
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json(
      { error: 'Valid message id or markAllRead is required' },
      { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
    );
  }

  const isRead = body.is_read ? 1 : 0;
  db.prepare('UPDATE messages SET is_read = ? WHERE id = ?').run(isRead, id);
  return NextResponse.json({ success: true, id, is_read: isRead }, { headers: PRIVATE_NO_STORE_HEADERS });
}

export async function DELETE(request: NextRequest) {
  const auth = requireAuth(request);
  if (!auth) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: PRIVATE_NO_STORE_HEADERS });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id || !/^\d+$/.test(id)) {
    return NextResponse.json(
      { error: 'Valid message id is required' },
      { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
    );
  }

  const db = getDb();
  db.prepare('DELETE FROM messages WHERE id = ?').run(Number(id));
  return NextResponse.json({ success: true }, { headers: PRIVATE_NO_STORE_HEADERS });
}
