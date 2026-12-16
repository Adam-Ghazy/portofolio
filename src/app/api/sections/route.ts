import { NextRequest, NextResponse } from 'next/server';
import getDb from '@/lib/db';
import { requireAuth } from '@/lib/auth';
import { contentCacheHeaders, PRIVATE_NO_STORE_HEADERS } from '@/lib/http-cache';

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

export async function GET(request: NextRequest) {
  const db = getDb();
  const isAdmin = Boolean(requireAuth(request));
  const slug = request.nextUrl.searchParams.get('slug');

  if (slug) {
    const section = db
      .prepare(
        isAdmin
          ? 'SELECT * FROM sections WHERE slug = ?'
          : 'SELECT * FROM sections WHERE slug = ? AND is_active = 1'
      )
      .get(slug);
    if (!section) {
      return NextResponse.json(
        { error: 'Section not found' },
        { status: 404, headers: contentCacheHeaders(request, isAdmin) }
      );
    }
    return NextResponse.json(section, { headers: contentCacheHeaders(request, isAdmin) });
  }

  const includeInactive = request.nextUrl.searchParams.get('all') === '1' && isAdmin;
  const sections = db
    .prepare(
      includeInactive
        ? 'SELECT * FROM sections ORDER BY sort_order, id'
        : 'SELECT * FROM sections WHERE is_active = 1 ORDER BY sort_order, id'
    )
    .all();

  return NextResponse.json(sections, { headers: contentCacheHeaders(request, includeInactive) });
}

export async function POST(request: NextRequest) {
  const auth = requireAuth(request);
  if (!auth) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: PRIVATE_NO_STORE_HEADERS });
  }

  const db = getDb();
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
    const result = db
      .prepare(
        `INSERT INTO sections (slug, title, subtitle, content, image_url, sort_order, is_active, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`
      )
      .run(slug, title, subtitle, content, imageUrl, sortOrder, isActive);

    return NextResponse.json({ id: result.lastInsertRowid }, { headers: PRIVATE_NO_STORE_HEADERS });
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

  db.prepare('DELETE FROM sections WHERE id = ?').run(id);
  return NextResponse.json({ success: true }, { headers: PRIVATE_NO_STORE_HEADERS });
}
