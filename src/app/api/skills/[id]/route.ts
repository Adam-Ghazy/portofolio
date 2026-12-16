import { NextRequest, NextResponse } from 'next/server';
import getDb from '@/lib/db';
import { requireAuth } from '@/lib/auth';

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

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = requireAuth(request);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const db = getDb();
  const { id } = await params;

  db.prepare('DELETE FROM skills WHERE id = ?').run(id);
  return NextResponse.json({ success: true });
}
