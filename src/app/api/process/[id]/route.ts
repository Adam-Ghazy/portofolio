import { NextRequest, NextResponse } from 'next/server';
import getDb from '@/lib/db';
import { requireAuth } from '@/lib/auth';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const db = getDb();
  const { id } = await params;
  const item = db.prepare('SELECT * FROM process_steps WHERE id = ?').get(id);
  if (!item) return NextResponse.json({ error: 'Process step not found' }, { status: 404 });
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

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = requireAuth(request);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const db = getDb();
  const { id } = await params;

  db.prepare('DELETE FROM process_steps WHERE id = ?').run(id);
  return NextResponse.json({ success: true });
}
