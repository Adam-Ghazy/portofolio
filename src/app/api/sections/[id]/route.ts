import { NextRequest, NextResponse } from 'next/server';
import getDb from '@/lib/db';
import { requireAuth } from '@/lib/auth';
import { PRIVATE_NO_STORE_HEADERS } from '@/lib/http-cache';

function isUniqueConstraintError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const msg = String((err as { message?: unknown }).message ?? '');
  return msg.includes('UNIQUE') || msg.includes('unique');
}

function normalizeBoolFlag(value: unknown, fallback: number): number {
  if (value === undefined || value === null) return fallback;
  if (typeof value === 'boolean') return value ? 1 : 0;
  return Number(value) ? 1 : 0;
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

  const slug = typeof body.slug === 'string' ? body.slug.trim().toLowerCase() : '';
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  if (!slug || !title) {
    return NextResponse.json(
      { error: 'Slug and title are required' },
      { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
    );
  }

  const subtitle = typeof body.subtitle === 'string' ? body.subtitle : '';
  const content = typeof body.content === 'string' ? body.content : '';
  const imageUrl = typeof body.image_url === 'string' ? body.image_url.trim() : '';
  const sortOrder = typeof body.sort_order === 'number' ? body.sort_order : 0;
  const isActive = normalizeBoolFlag(body.is_active, 1);

  try {
    const res = db
      .prepare(
        `UPDATE sections
         SET slug=?, title=?, subtitle=?, content=?, image_url=?, sort_order=?, is_active=?, updated_at=CURRENT_TIMESTAMP
         WHERE id=?`
      )
      .run(slug, title, subtitle, content, imageUrl, sortOrder, isActive, id);

    if (res.changes === 0) {
      return NextResponse.json({ error: 'Section not found' }, { status: 404, headers: PRIVATE_NO_STORE_HEADERS });
    }
    return NextResponse.json({ success: true }, { headers: PRIVATE_NO_STORE_HEADERS });
  } catch (err) {
    if (isUniqueConstraintError(err)) {
      return NextResponse.json(
        { error: 'Section slug already exists' },
        { status: 409, headers: PRIVATE_NO_STORE_HEADERS }
      );
    }
    throw err;
  }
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

  db.prepare('DELETE FROM sections WHERE id = ?').run(id);
  return NextResponse.json({ success: true }, { headers: PRIVATE_NO_STORE_HEADERS });
}
