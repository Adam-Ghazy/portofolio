import { NextRequest, NextResponse } from 'next/server';
import getDb from '@/lib/db';
import { requireAuth } from '@/lib/auth';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const db = getDb();
  const { id } = await params;
  const item = db.prepare('SELECT * FROM services WHERE id = ?').get(id);
  if (!item) return NextResponse.json({ error: 'Service not found' }, { status: 404 });
  return NextResponse.json(item);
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

  const title = typeof body.title === 'string' ? body.title.trim() : '';
  if (!title) {
    return NextResponse.json({ error: 'Title is required' }, { status: 400 });
  }

  const description = typeof body.description === 'string' ? body.description.trim() : '';
  const timeline = typeof body.timeline === 'string' ? body.timeline.trim() : '';
  const visualTheme =
    typeof body.visual_theme === 'string' && body.visual_theme.trim()
      ? body.visual_theme.trim()
      : 'mobile';
  const tags = typeof body.tags === 'string' ? body.tags.trim() : '';
  const sortOrder = body.sort_order ?? 0;
  const isActive = body.is_active ?? 1;

  db.prepare(
    `UPDATE services
     SET title=?, description=?, timeline=?, visual_theme=?, tags=?, sort_order=?, is_active=?, updated_at=CURRENT_TIMESTAMP
     WHERE id=?`
  ).run(title, description, timeline, visualTheme, tags, sortOrder, isActive, id);

  return NextResponse.json({ success: true });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = requireAuth(request);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const db = getDb();
  const { id } = await params;

  db.prepare('DELETE FROM services WHERE id = ?').run(id);
  return NextResponse.json({ success: true });
}
