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
        ? 'SELECT * FROM skills ORDER BY sort_order, id'
        : 'SELECT * FROM skills WHERE is_active = 1 ORDER BY sort_order, id'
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
  if (!title) {
    return NextResponse.json({ error: 'Title is required' }, { status: 400 });
  }

  const description = typeof body.description === 'string' ? body.description : '';
  const descriptionId =
    typeof body.description_id === 'string' && body.description_id
      ? body.description_id
      : description;
  const icon = typeof body.icon === 'string' ? body.icon : '';
  const badge = typeof body.badge === 'string' ? body.badge.trim() : '';
  const showInHero = body.show_in_hero === undefined ? 1 : body.show_in_hero ? 1 : 0;
  const sortOrder = typeof body.sort_order === 'number' ? body.sort_order : 0;
  const isActive = body.is_active ?? 1;

  const result = db
    .prepare(
      `INSERT INTO skills (title, description, description_id, icon, badge, show_in_hero, sort_order, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(title, description, descriptionId, icon, badge, showInHero, sortOrder, isActive);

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
  if (!title) {
    return NextResponse.json({ error: 'Title is required' }, { status: 400 });
  }

  const description = typeof body.description === 'string' ? body.description : '';
  const descriptionId =
    typeof body.description_id === 'string' && body.description_id
      ? body.description_id
      : description;
  const icon = typeof body.icon === 'string' ? body.icon : '';
  const badge = typeof body.badge === 'string' ? body.badge.trim() : '';
  const showInHero = body.show_in_hero === undefined ? 1 : body.show_in_hero ? 1 : 0;
  const sortOrder = body.sort_order ?? 0;
  const isActive = body.is_active ?? 1;

  db.prepare(
    `UPDATE skills
     SET title=?, description=?, description_id=?, icon=?, badge=?, show_in_hero=?, sort_order=?, is_active=?
     WHERE id=?`
  ).run(title, description, descriptionId, icon, badge, showInHero, sortOrder, isActive, id);

  return NextResponse.json({ success: true });
}

export async function DELETE(request: NextRequest) {
  const auth = requireAuth(request);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const db = getDb();
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });
  db.prepare('DELETE FROM skills WHERE id = ?').run(id);
  return NextResponse.json({ success: true });
}
