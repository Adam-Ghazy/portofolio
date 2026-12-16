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

  const degree = typeof body.degree === 'string' ? body.degree.trim() : '';
  const institution = typeof body.institution === 'string' ? body.institution.trim() : '';
  if (!degree || !institution) {
    return NextResponse.json(
      { error: 'Degree and institution are required' },
      { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
    );
  }

  const period = typeof body.period === 'string' ? body.period.trim() : '';
  const description = typeof body.description === 'string' ? body.description.trim() : '';
  const sortOrder = typeof body.sort_order === 'number' ? body.sort_order : 0;
  const isActive = normalizeBoolFlag(body.is_active, 1);

  const res = db
    .prepare(
      `UPDATE education
       SET degree=?, institution=?, period=?, description=?, sort_order=?, is_active=?
       WHERE id=?`
    )
    .run(degree, institution, period, description, sortOrder, isActive, id);

  if (res.changes === 0) {
    return NextResponse.json({ error: 'Education not found' }, { status: 404, headers: PRIVATE_NO_STORE_HEADERS });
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

  db.prepare('DELETE FROM education WHERE id = ?').run(id);
  return NextResponse.json({ success: true }, { headers: PRIVATE_NO_STORE_HEADERS });
}
