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
        ? 'SELECT * FROM process_steps WHERE id = ?'
        : 'SELECT * FROM process_steps WHERE id = ? AND is_active = 1'
    )
    .get(id);
  if (!item) {
    return NextResponse.json(
      { error: 'Process step not found' },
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
  const phase = typeof body.phase === 'string' ? body.phase.trim() : '';
  if (!title || !phase) {
    return NextResponse.json(
      { error: 'Title and phase are required' },
      { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
    );
  }

  const num = typeof body.num === 'string' && body.num.trim() ? body.num.trim() : '01';
  const triggerLabel = typeof body.trigger_label === 'string' ? body.trigger_label.trim() : '';
  const description = typeof body.description === 'string' ? body.description.trim() : '';
  const align = body.align === 'right' ? 'right' : 'left';
  const visualTheme =
    typeof body.visual_theme === 'string' && body.visual_theme.trim()
      ? body.visual_theme.trim()
      : 'architecture';
  const sortOrder = typeof body.sort_order === 'number' ? body.sort_order : 0;
  const isActive = body.is_active === undefined ? 1 : body.is_active ? 1 : 0;

  const res = db
    .prepare(
      `UPDATE process_steps
       SET num=?, phase=?, trigger_label=?, title=?, description=?, align=?, visual_theme=?, sort_order=?, is_active=?, updated_at=CURRENT_TIMESTAMP
       WHERE id=?`
    )
    .run(num, phase, triggerLabel, title, description, align, visualTheme, sortOrder, isActive, id);

  if (res.changes === 0) {
    return NextResponse.json({ error: 'Process step not found' }, { status: 404, headers: PRIVATE_NO_STORE_HEADERS });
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

  db.prepare('DELETE FROM process_steps WHERE id = ?').run(id);
  return NextResponse.json({ success: true }, { headers: PRIVATE_NO_STORE_HEADERS });
}
