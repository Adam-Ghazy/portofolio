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
        ? 'SELECT * FROM about_stats ORDER BY sort_order, id'
        : 'SELECT * FROM about_stats WHERE is_active = 1 ORDER BY sort_order, id'
    )
    .all();

  return NextResponse.json(items, { headers: publicCacheHeaders(request) });
}

export async function POST(request: NextRequest) {
  const auth = requireAuth(request);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const db = getDb();
  const body = await request.json();

  const value = typeof body.value === 'string' ? body.value.trim() : '';
  const label = typeof body.label === 'string' ? body.label.trim() : '';
  if (!value || !label) {
    return NextResponse.json({ error: 'Value and label are required' }, { status: 400 });
  }

  const labelId = typeof body.label_id === 'string' && body.label_id.trim() ? body.label_id.trim() : label;
  const sortOrder = typeof body.sort_order === 'number' ? body.sort_order : 0;
  const isActive = body.is_active ?? 1;

  const result = db
    .prepare('INSERT INTO about_stats (value, label, label_id, sort_order, is_active) VALUES (?, ?, ?, ?, ?)')
    .run(value, label, labelId, sortOrder, isActive);

  return NextResponse.json({ id: result.lastInsertRowid });
}

export async function PUT(request: NextRequest) {
  const auth = requireAuth(request);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const db = getDb();
  const body = await request.json();
  const { id } = body;
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });

  const value = typeof body.value === 'string' ? body.value.trim() : '';
  const label = typeof body.label === 'string' ? body.label.trim() : '';
  if (!value || !label) {
    return NextResponse.json({ error: 'Value and label are required' }, { status: 400 });
  }

  const labelId = typeof body.label_id === 'string' && body.label_id.trim() ? body.label_id.trim() : label;
  const sortOrder = body.sort_order ?? 0;
  const isActive = body.is_active ?? 1;

  db.prepare(
    'UPDATE about_stats SET value=?, label=?, label_id=?, sort_order=?, is_active=? WHERE id=?'
  ).run(value, label, labelId, sortOrder, isActive, id);

  return NextResponse.json({ success: true });
}

export async function DELETE(request: NextRequest) {
  const auth = requireAuth(request);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const db = getDb();
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });
  db.prepare('DELETE FROM about_stats WHERE id = ?').run(id);
  return NextResponse.json({ success: true });
}
