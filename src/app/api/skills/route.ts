import { NextRequest, NextResponse } from 'next/server';
import getDb from '@/lib/db';
import { requireAuth } from '@/lib/auth';
import { contentCacheHeaders, PRIVATE_NO_STORE_HEADERS } from '@/lib/http-cache';

function normalizeBoolFlag(value: unknown, fallback: number): number {
  if (value === undefined || value === null) return fallback;
  if (typeof value === 'boolean') return value ? 1 : 0;
  return Number(value) ? 1 : 0;
}

export async function GET(request: NextRequest) {
  const db = getDb();
  const isAdmin = Boolean(requireAuth(request));
  const includeInactive = request.nextUrl.searchParams.get('all') === '1' && isAdmin;
  const items = db
    .prepare(
      includeInactive
        ? 'SELECT * FROM skills ORDER BY sort_order, id'
        : 'SELECT * FROM skills WHERE is_active = 1 ORDER BY sort_order, id'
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
  if (!title) {
    return NextResponse.json({ error: 'Title is required' }, { status: 400, headers: PRIVATE_NO_STORE_HEADERS });
  }

  const description = typeof body.description === 'string' ? body.description.trim() : '';
  const badge = typeof body.badge === 'string' ? body.badge.trim() : '';
  const showInHero = normalizeBoolFlag(body.show_in_hero, 1);
  const sortOrder = typeof body.sort_order === 'number' ? body.sort_order : 0;
  const isActive = normalizeBoolFlag(body.is_active, 1);

  const result = db
    .prepare(
      `INSERT INTO skills (title, description, badge, show_in_hero, sort_order, is_active)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .run(title, description, badge, showInHero, sortOrder, isActive);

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
  if (!title) {
    return NextResponse.json({ error: 'Title is required' }, { status: 400, headers: PRIVATE_NO_STORE_HEADERS });
  }

  const description = typeof body.description === 'string' ? body.description.trim() : '';
  const badge = typeof body.badge === 'string' ? body.badge.trim() : '';
  const showInHero = normalizeBoolFlag(body.show_in_hero, 1);
  const sortOrder = typeof body.sort_order === 'number' ? body.sort_order : 0;
  const isActive = normalizeBoolFlag(body.is_active, 1);

  const res = db
    .prepare(
      `UPDATE skills
       SET title=?, description=?, badge=?, show_in_hero=?, sort_order=?, is_active=?
       WHERE id=?`
    )
    .run(title, description, badge, showInHero, sortOrder, isActive, id);

  if (res.changes === 0) {
    return NextResponse.json({ error: 'Skill not found' }, { status: 404, headers: PRIVATE_NO_STORE_HEADERS });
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

  db.prepare('DELETE FROM skills WHERE id = ?').run(id);
  return NextResponse.json({ success: true }, { headers: PRIVATE_NO_STORE_HEADERS });
}
