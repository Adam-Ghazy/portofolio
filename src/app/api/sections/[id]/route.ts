import { NextRequest, NextResponse } from 'next/server';
import getDb from '@/lib/db';
import { requireAuth } from '@/lib/auth';

function isUniqueConstraintError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const msg = String((err as { message?: unknown }).message ?? '');
  return msg.includes('UNIQUE') || msg.includes('unique');
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = requireAuth(request);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const db = getDb();
  const { id } = await params;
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

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = requireAuth(request);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const db = getDb();
  const { id } = await params;

  db.prepare('DELETE FROM sections WHERE id = ?').run(id);
  return NextResponse.json({ success: true });
}
