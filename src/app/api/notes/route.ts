import { NextRequest, NextResponse } from 'next/server';
import getDb from '@/lib/db';
import { requireAuth } from '@/lib/auth';
import { contentCacheHeaders, PRIVATE_NO_STORE_HEADERS } from '@/lib/http-cache';
import { computeReadTime } from '@/lib/read-time';

function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'note'
  );
}

function makeUniqueSlug(baseSlug: string, excludeId?: number | string): string {
  const db = getDb();
  let candidate = baseSlug;
  let suffix = 2;
  while (true) {
    const existing = excludeId
      ? db.prepare('SELECT id FROM notes WHERE slug = ? AND id != ?').get(candidate, excludeId)
      : db.prepare('SELECT id FROM notes WHERE slug = ?').get(candidate);
    if (!existing) return candidate;
    candidate = `${baseSlug}-${suffix}`;
    suffix += 1;
  }
}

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
    const note = db
      .prepare(
        isAdmin
          ? 'SELECT * FROM notes WHERE slug = ?'
          : 'SELECT * FROM notes WHERE slug = ? AND is_active = 1'
      )
      .get(slug);
    if (!note) {
      return NextResponse.json(
        { error: 'Note not found' },
        { status: 404, headers: contentCacheHeaders(request, isAdmin) }
      );
    }
    return NextResponse.json(note, { headers: contentCacheHeaders(request, isAdmin) });
  }

  const includeInactive = request.nextUrl.searchParams.get('all') === '1' && isAdmin;
  const items = db
    .prepare(
      includeInactive
        ? 'SELECT * FROM notes ORDER BY sort_order, id'
        : 'SELECT * FROM notes WHERE is_active = 1 ORDER BY sort_order, id'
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

  const rawSlug = typeof body.slug === 'string' ? body.slug.trim() : '';
  const slug = rawSlug ? slugify(rawSlug) : makeUniqueSlug(slugify(title));

  if (rawSlug) {
    const conflict = db.prepare('SELECT id FROM notes WHERE slug = ?').get(slug);
    if (conflict) {
      return NextResponse.json(
        { error: 'A note with this slug already exists' },
        { status: 409, headers: PRIVATE_NO_STORE_HEADERS }
      );
    }
  }

  const category =
    typeof body.category === 'string' && body.category.trim() ? body.category.trim() : 'Frontend';
  const date = typeof body.date === 'string' ? body.date.trim() : '';
  const content = typeof body.content === 'string' ? body.content : '';
  const readTime = computeReadTime(content);
  const excerpt = typeof body.excerpt === 'string' ? body.excerpt.trim() : '';
  const imageUrl = typeof body.image_url === 'string' ? body.image_url.trim() : '';
  const visualTheme =
    typeof body.visual_theme === 'string' && body.visual_theme.trim()
      ? body.visual_theme.trim()
      : 'offline';
  const isFeatured = normalizeBoolFlag(body.is_featured, 0);
  const sortOrder = typeof body.sort_order === 'number' ? body.sort_order : 0;
  const isActive = normalizeBoolFlag(body.is_active, 1);

  try {
    const result = db
      .prepare(
        `INSERT INTO notes (
          slug, title, category, date, read_time, excerpt, content, image_url,
          visual_theme, is_featured, sort_order, is_active, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`
      )
      .run(
        slug,
        title,
        category,
        date,
        readTime,
        excerpt,
        content,
        imageUrl,
        visualTheme,
        isFeatured,
        sortOrder,
        isActive
      );

    return NextResponse.json(
      { id: result.lastInsertRowid, slug, read_time: readTime },
      { headers: PRIVATE_NO_STORE_HEADERS }
    );
  } catch (err) {
    if (isUniqueConstraintError(err)) {
      return NextResponse.json(
        { error: 'A note with this slug already exists' },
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

  const title = typeof body.title === 'string' ? body.title.trim() : '';
  if (!title) {
    return NextResponse.json({ error: 'Title is required' }, { status: 400, headers: PRIVATE_NO_STORE_HEADERS });
  }

  const rawSlug = typeof body.slug === 'string' ? body.slug.trim() : '';
  const slug = rawSlug ? slugify(rawSlug) : makeUniqueSlug(slugify(title), id);

  const category =
    typeof body.category === 'string' && body.category.trim() ? body.category.trim() : 'Frontend';
  const date = typeof body.date === 'string' ? body.date.trim() : '';
  const content = typeof body.content === 'string' ? body.content : '';
  const readTime = computeReadTime(content);
  const excerpt = typeof body.excerpt === 'string' ? body.excerpt.trim() : '';
  const imageUrl = typeof body.image_url === 'string' ? body.image_url.trim() : '';
  const visualTheme =
    typeof body.visual_theme === 'string' && body.visual_theme.trim()
      ? body.visual_theme.trim()
      : 'offline';
  const isFeatured = normalizeBoolFlag(body.is_featured, 0);
  const sortOrder = typeof body.sort_order === 'number' ? body.sort_order : 0;
  const isActive = normalizeBoolFlag(body.is_active, 1);

  try {
    const res = db
      .prepare(
        `UPDATE notes
         SET slug=?, title=?, category=?, date=?, read_time=?, excerpt=?, content=?,
             image_url=?, visual_theme=?, is_featured=?, sort_order=?, is_active=?,
             updated_at=CURRENT_TIMESTAMP
         WHERE id=?`
      )
      .run(
        slug,
        title,
        category,
        date,
        readTime,
        excerpt,
        content,
        imageUrl,
        visualTheme,
        isFeatured,
        sortOrder,
        isActive,
        id
      );

    if (res.changes === 0) {
      return NextResponse.json({ error: 'Note not found' }, { status: 404, headers: PRIVATE_NO_STORE_HEADERS });
    }
    return NextResponse.json({ success: true, slug, read_time: readTime }, { headers: PRIVATE_NO_STORE_HEADERS });
  } catch (err) {
    if (isUniqueConstraintError(err)) {
      return NextResponse.json(
        { error: 'A note with this slug already exists' },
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

  db.prepare('DELETE FROM notes WHERE id = ?').run(id);
  return NextResponse.json({ success: true }, { headers: PRIVATE_NO_STORE_HEADERS });
}
