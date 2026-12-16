import { NextRequest, NextResponse } from 'next/server';
import getDb from '@/lib/db';
import { requireAuth } from '@/lib/auth';
import { contentCacheHeaders, PRIVATE_NO_STORE_HEADERS } from '@/lib/http-cache';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const db = getDb();
  const isAdmin = Boolean(requireAuth(request));
  const { id } = await params;
  const item = db
    .prepare(
      isAdmin
        ? 'SELECT * FROM faqs WHERE id = ?'
        : 'SELECT * FROM faqs WHERE id = ? AND is_active = 1'
    )
    .get(id);
  if (!item) {
    return NextResponse.json(
      { error: 'FAQ not found' },
      { status: 404, headers: contentCacheHeaders(request, isAdmin) }
    );
  }
  return NextResponse.json(item, { headers: contentCacheHeaders(request, isAdmin) });
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = requireAuth(request);
  if (!auth) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: PRIVATE_NO_STORE_HEADERS });
  }

  const db = getDb();
  const { id } = await params;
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

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = requireAuth(request);
  if (!auth) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: PRIVATE_NO_STORE_HEADERS });
  }

  const db = getDb();
  const { id } = await params;

  db.prepare('DELETE FROM faqs WHERE id = ?').run(id);
  return NextResponse.json({ success: true }, { headers: PRIVATE_NO_STORE_HEADERS });
}
