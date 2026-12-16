import { NextRequest, NextResponse } from 'next/server';
import getDb from '@/lib/db';
import { requireAuth } from '@/lib/auth';

function publicCacheHeaders(request: NextRequest) {
  return {
    'Cache-Control':
      request.cookies.has('admin_token') || request.headers.has('authorization')
        ? 'private, no-store'
        : 'public, s-maxage=300, stale-while-revalidate=600',
    Vary: 'Cookie, Authorization',
  };
}

export async function GET(request: NextRequest) {
  const db = getDb();
  const includeInactive =
    request.nextUrl.searchParams.get('all') === '1' && Boolean(requireAuth(request));
  const items = db
    .prepare(
      includeInactive
        ? 'SELECT * FROM process_steps ORDER BY sort_order, id'
        : 'SELECT * FROM process_steps WHERE is_active = 1 ORDER BY sort_order, id'
    )
    .all();

  return NextResponse.json(items, { headers: publicCacheHeaders(request) });
}

export async function POST(request: NextRequest) {
  const auth = requireAuth(request);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const db = getDb();
  const body = await request.json();

  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const phase = typeof body.phase === 'string' ? body.phase.trim() : '';
  if (!title || !phase) {
    return NextResponse.json({ error: 'Title and phase are required' }, { status: 400 });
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
  const isActive = body.is_active ?? 1;

  const result = db
    .prepare(
      `INSERT INTO process_steps (num, phase, trigger_label, title, description, align, visual_theme, sort_order, is_active, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`
    )
    .run(num, phase, triggerLabel, title, description, align, visualTheme, sortOrder, isActive);

  return NextResponse.json({ id: result.lastInsertRowid });
}

export async function PUT(request: NextRequest) {
  const auth = requireAuth(request);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const db = getDb();
  const body = await request.json();
  const { id } = body;
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });

  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const phase = typeof body.phase === 'string' ? body.phase.trim() : '';
  if (!title || !phase) {
    return NextResponse.json({ error: 'Title and phase are required' }, { status: 400 });
  }

  const num = typeof body.num === 'string' && body.num.trim() ? body.num.trim() : '01';
  const triggerLabel = typeof body.trigger_label === 'string' ? body.trigger_label.trim() : '';
  const description = typeof body.description === 'string' ? body.description.trim() : '';
  const align = body.align === 'right' ? 'right' : 'left';
  const visualTheme =
    typeof body.visual_theme === 'string' && body.visual_theme.trim()
      ? body.visual_theme.trim()
      : 'architecture';
  const sortOrder = body.sort_order ?? 0;
  const isActive = body.is_active ?? 1;

  db.prepare(
    `UPDATE process_steps
     SET num=?, phase=?, trigger_label=?, title=?, description=?, align=?, visual_theme=?, sort_order=?, is_active=?, updated_at=CURRENT_TIMESTAMP
     WHERE id=?`
  ).run(num, phase, triggerLabel, title, description, align, visualTheme, sortOrder, isActive, id);

  return NextResponse.json({ success: true });
}

export async function DELETE(request: NextRequest) {
  const auth = requireAuth(request);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const db = getDb();
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });

  db.prepare('DELETE FROM process_steps WHERE id = ?').run(id);
  return NextResponse.json({ success: true });
}
