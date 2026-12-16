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
  const experiences = db
    .prepare(
      includeInactive
        ? 'SELECT * FROM experiences ORDER BY sort_order, id'
        : 'SELECT * FROM experiences WHERE is_active = 1 ORDER BY sort_order, id'
    )
    .all();

  return NextResponse.json(experiences, { headers: contentCacheHeaders(request, includeInactive) });
}

export async function POST(request: NextRequest) {
  const auth = requireAuth(request);
  if (!auth) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: PRIVATE_NO_STORE_HEADERS });
  }

  const db = getDb();
  const body = await request.json();

  const company = typeof body.company === 'string' ? body.company.trim() : '';
  const position = typeof body.position === 'string' ? body.position.trim() : '';
  if (!company || !position) {
    return NextResponse.json(
      { error: 'Company and position are required' },
      { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
    );
  }

  const period = typeof body.period === 'string' ? body.period.trim() : '';
  const description = typeof body.description === 'string' ? body.description.trim() : '';
  const sortOrder = typeof body.sort_order === 'number' ? body.sort_order : 0;
  const isActive = normalizeBoolFlag(body.is_active, 1);

  const result = db
    .prepare(
      `INSERT INTO experiences (company, position, period, description, sort_order, is_active, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`
    )
    .run(company, position, period, description, sortOrder, isActive);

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

  const company = typeof body.company === 'string' ? body.company.trim() : '';
  const position = typeof body.position === 'string' ? body.position.trim() : '';
  if (!company || !position) {
    return NextResponse.json(
      { error: 'Company and position are required' },
      { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
    );
  }

  const period = typeof body.period === 'string' ? body.period.trim() : '';
  const description = typeof body.description === 'string' ? body.description.trim() : '';
  const sortOrder = typeof body.sort_order === 'number' ? body.sort_order : 0;
  const isActive = normalizeBoolFlag(body.is_active, 1);

  const res = db
    .prepare(
      `UPDATE experiences
       SET company=?, position=?, period=?, description=?, sort_order=?, is_active=?, updated_at=CURRENT_TIMESTAMP
       WHERE id=?`
    )
    .run(company, position, period, description, sortOrder, isActive, id);

  if (res.changes === 0) {
    return NextResponse.json({ error: 'Experience not found' }, { status: 404, headers: PRIVATE_NO_STORE_HEADERS });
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

  db.prepare('DELETE FROM experiences WHERE id = ?').run(id);
  return NextResponse.json({ success: true }, { headers: PRIVATE_NO_STORE_HEADERS });
}
