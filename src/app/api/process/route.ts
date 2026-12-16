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
        ? 'SELECT * FROM process_steps ORDER BY sort_order, id'
        : 'SELECT * FROM process_steps WHERE is_active = 1 ORDER BY sort_order, id'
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

  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const phase = typeof body.phase === 'string' ? body.phase.trim() : '';
  if (!title || !phase) {
    return NextResponse.json(
      { error: 'Title and phase are required' },
      { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
    );
  }

  const countRow = db.prepare('SELECT COUNT(*) as c FROM process_steps').get() as { c: number };
  const defaultNum = String(countRow.c + 1).padStart(2, '0');
  const num = typeof body.num === 'string' && body.num.trim() ? body.num.trim() : defaultNum;
  const triggerLabel = typeof body.trigger_label === 'string' ? body.trigger_label.trim() : '';
  const description = typeof body.description === 'string' ? body.description.trim() : '';
  const align = body.align === 'right' ? 'right' : 'left';
  const visualTheme =
    typeof body.visual_theme === 'string' && body.visual_theme.trim()
      ? body.visual_theme.trim()
      : 'architecture';
  const sortOrder = typeof body.sort_order === 'number' ? body.sort_order : countRow.c + 1;
  const isActive = body.is_active === undefined ? 1 : body.is_active ? 1 : 0;

  const result = db
    .prepare(
      `INSERT INTO process_steps (num, phase, trigger_label, title, description, align, visual_theme, sort_order, is_active, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`
    )
    .run(num, phase, triggerLabel, title, description, align, visualTheme, sortOrder, isActive);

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

  db.prepare('DELETE FROM process_steps WHERE id = ?').run(id);
  return NextResponse.json({ success: true }, { headers: PRIVATE_NO_STORE_HEADERS });
}
