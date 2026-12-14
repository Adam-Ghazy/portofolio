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

function isUniqueConstraintError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const msg = String((err as { message?: unknown }).message ?? '');
  return msg.includes('UNIQUE') || msg.includes('unique');
}

export async function GET(request: NextRequest) {
  const db = getDb();
  const { searchParams } = new URL(request.url);
  const slug = searchParams.get('slug');

  if (slug) {
    const section = db.prepare('SELECT * FROM sections WHERE slug = ?').get(slug);
    return NextResponse.json(section ?? null, { headers: publicCacheHeaders(request) });
  }

  const includeInactive =
    request.nextUrl.searchParams.get('all') === '1' && Boolean(requireAuth(request));
  const sections = db
    .prepare(
      includeInactive
        ? 'SELECT * FROM sections ORDER BY sort_order, id'
        : 'SELECT * FROM sections WHERE is_active = 1 ORDER BY sort_order, id'
    )
    .all();

  return NextResponse.json(sections, { headers: publicCacheHeaders(request) });
}

export async function POST(request: NextRequest) {
  const auth = requireAuth(request);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const db = getDb();
  const body = await request.json();

  const slug = typeof body.slug === 'string' ? body.slug.trim() : '';
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  if (!slug || !title) {
    return NextResponse.json({ error: 'Slug and title are required' }, { status: 400 });
  }

  const titleId = typeof body.title_id === 'string' && body.title_id.trim() ? body.title_id.trim() : title;
  const subtitle = typeof body.subtitle === 'string' ? body.subtitle : '';
  const subtitleId =
    typeof body.subtitle_id === 'string' && body.subtitle_id ? body.subtitle_id : subtitle;
  const content = typeof body.content === 'string' ? body.content : '';
  const contentId =
    typeof body.content_id === 'string' && body.content_id ? body.content_id : content;
  const imageUrl = typeof body.image_url === 'string' ? body.image_url : '';
  const sortOrder = typeof body.sort_order === 'number' ? body.sort_order : 0;
  const isActive = body.is_active ?? 1;

  try {
    const result = db
      .prepare(
        `INSERT INTO sections (slug, title, title_id, subtitle, subtitle_id, content, content_id, image_url, sort_order, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        slug,
        title,
        titleId,
        subtitle,
        subtitleId,
        content,
        contentId,
        imageUrl,
        sortOrder,
        isActive
      );

    return NextResponse.json({ id: result.lastInsertRowid });
  } catch (err) {
    if (isUniqueConstraintError(err)) {
      return NextResponse.json({ error: 'Section slug already exists' }, { status: 409 });
    }
    throw err;
  }
}

export async function PUT(request: NextRequest) {
  const auth = requireAuth(request);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const db = getDb();
  const body = await request.json();
  const { id } = body;
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });

  const slug = typeof body.slug === 'string' ? body.slug.trim() : '';
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  if (!slug || !title) {
    return NextResponse.json({ error: 'Slug and title are required' }, { status: 400 });
  }

  const titleId = typeof body.title_id === 'string' && body.title_id.trim() ? body.title_id.trim() : title;
  const subtitle = typeof body.subtitle === 'string' ? body.subtitle : '';
  const subtitleId =
    typeof body.subtitle_id === 'string' && body.subtitle_id ? body.subtitle_id : subtitle;
  const content = typeof body.content === 'string' ? body.content : '';
  const contentId =
    typeof body.content_id === 'string' && body.content_id ? body.content_id : content;
  const imageUrl = typeof body.image_url === 'string' ? body.image_url : '';
  const sortOrder = body.sort_order ?? 0;
  const isActive = body.is_active ?? 1;

  try {
    db.prepare(
      `UPDATE sections
       SET slug=?, title=?, title_id=?, subtitle=?, subtitle_id=?, content=?, content_id=?,
           image_url=?, sort_order=?, is_active=?, updated_at=CURRENT_TIMESTAMP
       WHERE id=?`
    ).run(
      slug,
      title,
      titleId,
      subtitle,
      subtitleId,
      content,
      contentId,
      imageUrl,
      sortOrder,
      isActive,
      id
    );
    return NextResponse.json({ success: true });
  } catch (err) {
    if (isUniqueConstraintError(err)) {
      return NextResponse.json({ error: 'Section slug already exists' }, { status: 409 });
    }
    throw err;
  }
}

export async function DELETE(request: NextRequest) {
  const auth = requireAuth(request);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const db = getDb();
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');

  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });

  db.prepare('DELETE FROM sections WHERE id = ?').run(id);
  return NextResponse.json({ success: true });
}
