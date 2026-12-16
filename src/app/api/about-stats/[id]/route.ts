import { NextRequest, NextResponse } from 'next/server';
import getDb from '@/lib/db';
import { requireAuth } from '@/lib/auth';
import { PRIVATE_NO_STORE_HEADERS } from '@/lib/http-cache';

function normalizeBoolFlag(value: unknown, fallback: number): number {
  if (value === undefined || value === null) return fallback;
  if (typeof value === 'boolean') return value ? 1 : 0;
  return Number(value) ? 1 : 0;
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = requireAuth(request);
  if (!auth) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: PRIVATE_NO_STORE_HEADERS });
  }

  const db = getDb();
  const { id } = await params;
  const body = await request.json();

  const value = typeof body.value === 'string' ? body.value.trim() : '';
  const label = typeof body.label === 'string' ? body.label.trim() : '';
  if (!value || !label) {
    return NextResponse.json(
      { error: 'Value and label are required' },
      { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
    );
  }

  const sortOrder = typeof body.sort_order === 'number' ? body.sort_order : 0;
  const isActive = normalizeBoolFlag(body.is_active, 1);

  const res = db
    .prepare('UPDATE about_stats SET value=?, label=?, sort_order=?, is_active=? WHERE id=?')
    .run(value, label, sortOrder, isActive, id);

  if (res.changes === 0) {
    return NextResponse.json({ error: 'Stat not found' }, { status: 404, headers: PRIVATE_NO_STORE_HEADERS });
  }

  return NextResponse.json({ success: true }, { headers: PRIVATE_NO_STORE_HEADERS });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = requireAuth(request);
  if (!auth) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: PRIVATE_NO_STORE_HEADERS });
  }

  const db = getDb();
  const { id } = await params;

  db.prepare('DELETE FROM about_stats WHERE id = ?').run(id);
  return NextResponse.json({ success: true }, { headers: PRIVATE_NO_STORE_HEADERS });
}
