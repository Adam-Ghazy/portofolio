import { NextRequest, NextResponse } from 'next/server';
import getDb from '@/lib/db';
import { requireAuth } from '@/lib/auth';
import { contentCacheHeaders, PRIVATE_NO_STORE_HEADERS } from '@/lib/http-cache';

export async function GET(request: NextRequest) {
  const db = getDb();
  const isAdmin = Boolean(requireAuth(request));
  const includeInactive = request.nextUrl.searchParams.get('all') === '1' && isAdmin;
  const items = db
    .prepare(
      includeInactive
        ? 'SELECT * FROM faqs ORDER BY sort_order, id'
        : 'SELECT * FROM faqs WHERE is_active = 1 ORDER BY sort_order, id'
    )
    .all();

  return NextResponse.json(items, { headers: contentCacheHeaders(request, includeInactive) });
}

export async function POST(request: NextRequest) {
  const auth = requireAuth(request);
  if (!auth) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: PRIVATE_NO_STORE_HEADERS });
  }

  const db = getDb();
  const body = await request.json();

  const question = typeof body.question === 'string' ? body.question.trim() : '';
  const answer = typeof body.answer === 'string' ? body.answer.trim() : '';
  if (!question || !answer) {
    return NextResponse.json(
      { error: 'Question and answer are required' },
      { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
    );
  }

  const sortOrder = typeof body.sort_order === 'number' ? body.sort_order : 0;
  const isActive = body.is_active === undefined ? 1 : body.is_active ? 1 : 0;

  const result = db
    .prepare(
      `INSERT INTO faqs (question, answer, sort_order, is_active, updated_at)
       VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)`
    )
    .run(question, answer, sortOrder, isActive);

  return NextResponse.json({ id: result.lastInsertRowid }, { headers: PRIVATE_NO_STORE_HEADERS });
}

export async function PUT(request: NextRequest) {
  const auth = requireAuth(request);
  if (!auth) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: PRIVATE_NO_STORE_HEADERS });
  }

  const db = getDb();
  const body = await request.json();
  const { id } = body;
  if (!id) {
    return NextResponse.json({ error: 'id required' }, { status: 400, headers: PRIVATE_NO_STORE_HEADERS });
  }

  const question = typeof body.question === 'string' ? body.question.trim() : '';
  const answer = typeof body.answer === 'string' ? body.answer.trim() : '';
  if (!question || !answer) {
    return NextResponse.json(
      { error: 'Question and answer are required' },
      { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
    );
  }

  const sortOrder = typeof body.sort_order === 'number' ? body.sort_order : 0;
  const isActive = body.is_active === undefined ? 1 : body.is_active ? 1 : 0;

  const res = db
    .prepare(
      `UPDATE faqs
       SET question=?, answer=?, sort_order=?, is_active=?, updated_at=CURRENT_TIMESTAMP
       WHERE id=?`
    )
    .run(question, answer, sortOrder, isActive, id);

  if (res.changes === 0) {
    return NextResponse.json({ error: 'FAQ not found' }, { status: 404, headers: PRIVATE_NO_STORE_HEADERS });
  }

  return NextResponse.json({ success: true }, { headers: PRIVATE_NO_STORE_HEADERS });
}

export async function DELETE(request: NextRequest) {
  const auth = requireAuth(request);
  if (!auth) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: PRIVATE_NO_STORE_HEADERS });
  }

  const db = getDb();
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) {
    return NextResponse.json({ error: 'id required' }, { status: 400, headers: PRIVATE_NO_STORE_HEADERS });
  }

  db.prepare('DELETE FROM faqs WHERE id = ?').run(id);
  return NextResponse.json({ success: true }, { headers: PRIVATE_NO_STORE_HEADERS });
}
