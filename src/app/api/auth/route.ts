import { NextRequest, NextResponse } from 'next/server';
import getDb from '@/lib/db';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { getJwtSecret } from '@/lib/jwt-secret';
import { getTrustedClientIp } from '@/lib/client-ip';
import { PRIVATE_NO_STORE_HEADERS } from '@/lib/http-cache';

const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILED_ATTEMPTS_PER_KEY = 5;
const MAX_TRACKED_ENTRIES = 10_000;

type LoginAttemptEntry = {
  failures: number;
  windowStart: number;
};

const loginAttempts = new Map<string, LoginAttemptEntry>();

function pruneAttempts(now: number): void {
  if (loginAttempts.size < MAX_TRACKED_ENTRIES) return;
  for (const [key, entry] of loginAttempts) {
    if (now - entry.windowStart >= LOGIN_WINDOW_MS) {
      loginAttempts.delete(key);
    }
  }
  if (loginAttempts.size >= MAX_TRACKED_ENTRIES) {
    const oldest = loginAttempts.keys().next().value;
    if (oldest !== undefined) loginAttempts.delete(oldest);
  }
}

function getRetryAfterSeconds(keys: string[], now: number): number | null {
  let maxRemainingMs = 0;
  for (const key of keys) {
    const entry = loginAttempts.get(key);
    if (!entry) continue;
    const elapsed = now - entry.windowStart;
    if (elapsed >= LOGIN_WINDOW_MS) {
      loginAttempts.delete(key);
      continue;
    }
    if (entry.failures >= MAX_FAILED_ATTEMPTS_PER_KEY) {
      maxRemainingMs = Math.max(maxRemainingMs, LOGIN_WINDOW_MS - elapsed);
    }
  }
  return maxRemainingMs > 0 ? Math.ceil(maxRemainingMs / 1000) : null;
}

function recordFailedAttempt(keys: string[], now: number): void {
  pruneAttempts(now);
  for (const key of keys) {
    const entry = loginAttempts.get(key);
    if (entry && now - entry.windowStart < LOGIN_WINDOW_MS) {
      entry.failures += 1;
    } else {
      loginAttempts.set(key, { failures: 1, windowStart: now });
    }
  }
}

function clearAttempts(keys: string[]): void {
  for (const key of keys) {
    loginAttempts.delete(key);
  }
}

export async function POST(request: NextRequest) {
  const jwtSecret = getJwtSecret();
  if (!jwtSecret) {
    return NextResponse.json(
      { error: 'Authentication is not configured on this server.' },
      { status: 500, headers: PRIVATE_NO_STORE_HEADERS }
    );
  }

  let body: Record<string, unknown>;
  try {
    const parsed = await request.json();
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return NextResponse.json(
        { error: 'Invalid request body' },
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

  const username = typeof body.username === 'string' ? body.username.trim() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!username || !password) {
    return NextResponse.json(
      { error: 'Username and password required' },
      { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
    );
  }

  const now = Date.now();
  const trustedIp = getTrustedClientIp(request);
  const rateLimitKeys = trustedIp
    ? [`ip:${trustedIp}`, `acct:${trustedIp}:${username.toLowerCase()}`]
    : [`user:${username.toLowerCase()}`];

  const retryAfter = getRetryAfterSeconds(rateLimitKeys, now);
  if (retryAfter !== null) {
    return NextResponse.json(
      { error: 'Too many failed login attempts. Please try again later.' },
      {
        status: 429,
        headers: {
          ...PRIVATE_NO_STORE_HEADERS,
          'Retry-After': String(retryAfter),
        },
      }
    );
  }

  const db = getDb();
  const user = db
    .prepare('SELECT id, username, password_hash FROM admin_users WHERE username = ?')
    .get(username) as { id: number; username: string; password_hash: string } | undefined;

  if (!user) {
    recordFailedAttempt(rateLimitKeys, now);
    return NextResponse.json(
      { error: 'Invalid credentials' },
      { status: 401, headers: PRIVATE_NO_STORE_HEADERS }
    );
  }

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) {
    recordFailedAttempt(rateLimitKeys, now);
    return NextResponse.json(
      { error: 'Invalid credentials' },
      { status: 401, headers: PRIVATE_NO_STORE_HEADERS }
    );
  }

  clearAttempts(rateLimitKeys);

  const token = jwt.sign({ id: user.id, username: user.username }, jwtSecret, {
    expiresIn: '7d',
  });

  const response = NextResponse.json(
    { success: true },
    { headers: PRIVATE_NO_STORE_HEADERS }
  );
  response.cookies.set('admin_token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60,
    path: '/',
  });

  return response;
}

export async function DELETE() {
  const response = NextResponse.json(
    { success: true },
    { headers: PRIVATE_NO_STORE_HEADERS }
  );
  response.cookies.delete('admin_token');
  return response;
}
