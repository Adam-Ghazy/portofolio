import { NextRequest, NextResponse } from 'next/server';
import getDb from '@/lib/db';
import { requireAuth } from '@/lib/auth';
import { contentCacheHeaders, PRIVATE_NO_STORE_HEADERS } from '@/lib/http-cache';

function normalizeBoolFlag(value: unknown, fallback: number): number {
  if (value === undefined || value === null) return fallback;
  if (typeof value === 'boolean') return value ? 1 : 0;
  return Number(value) ? 1 : 0;
}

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
        ? 'SELECT * FROM services WHERE id = ?'
        : 'SELECT * FROM services WHERE id = ? AND is_active = 1'
    )
    .get(id);
  if (!item) {
    return NextResponse.json(
      { error: 'Service not found' },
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

  const title = typeof body.title === 'string' ? body.title.trim() : '';
  if (!title) {
    return NextResponse.json({ error: 'Title is required' }, { status: 400, headers: PRIVATE_NO_STORE_HEADERS });
  }

  const description = typeof body.description === 'string' ? body.description.trim() : '';
  const timeline = typeof body.timeline === 'string' ? body.timeline.trim() : '';
  const visualTheme =
    typeof body.visual_theme === 'string' && body.visual_theme.trim()
      ? body.visual_theme.trim()
      : 'mobile';
  const sortOrder = typeof body.sort_order === 'number' ? body.sort_order : 0;
  const isActive = normalizeBoolFlag(body.is_active, 1);

  const res = db
    .prepare(
      `UPDATE services
       SET title=?, description=?, timeline=?, visual_theme=?, sort_order=?, is_active=?, updated_at=CURRENT_TIMESTAMP
       WHERE id=?`
    )
    .run(title, description, timeline, visualTheme, sortOrder, isActive, id);

  if (res.changes === 0) {
    return NextResponse.json({ error: 'Service not found' }, { status: 404, headers: PRIVATE_NO_STORE_HEADERS });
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

  db.prepare('DELETE FROM services WHERE id = ?').run(id);
  return NextResponse.json({ success: true }, { headers: PRIVATE_NO_STORE_HEADERS });
}
