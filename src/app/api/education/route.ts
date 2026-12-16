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

export async function GET(request: NextRequest) {
  const db = getDb();
  const includeInactive =
    request.nextUrl.searchParams.get('all') === '1' && Boolean(requireAuth(request));
  const education = db
    .prepare(
      includeInactive
        ? 'SELECT * FROM education ORDER BY sort_order, id'
        : 'SELECT * FROM education WHERE is_active = 1 ORDER BY sort_order, id'
    )
    .all();

  return NextResponse.json(education, { headers: publicCacheHeaders(request) });
}

export async function POST(request: NextRequest) {
  const auth = requireAuth(request);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const db = getDb();
  const body = await request.json();

  const degree = typeof body.degree === 'string' ? body.degree.trim() : '';
  const institution = typeof body.institution === 'string' ? body.institution.trim() : '';
  if (!degree || !institution) {
    return NextResponse.json({ error: 'Degree and institution are required' }, { status: 400 });
  }

  const degreeId =
    typeof body.degree_id === 'string' && body.degree_id.trim() ? body.degree_id.trim() : degree;
  const location = typeof body.location === 'string' ? body.location : '';
  const period = typeof body.period === 'string' ? body.period : '';
  const gpa = typeof body.gpa === 'string' ? body.gpa : '';
  const description = typeof body.description === 'string' ? body.description : '';
  const descriptionId =
    typeof body.description_id === 'string' && body.description_id
      ? body.description_id
      : description;
  const sortOrder = body.sort_order ?? 0;
  const isActive = body.is_active ?? 1;

  const result = db
    .prepare(
      `INSERT INTO education (degree, degree_id, institution, location, period, gpa, description, description_id, sort_order, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      degree,
      degreeId,
      institution,
      location,
      period,
      gpa,
      description,
      descriptionId,
      sortOrder,
      isActive
    );

  return NextResponse.json({ id: result.lastInsertRowid });
}

export async function PUT(request: NextRequest) {
  const auth = requireAuth(request);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const db = getDb();
  const body = await request.json();
  const { id } = body;
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });

  const degree = typeof body.degree === 'string' ? body.degree.trim() : '';
  const institution = typeof body.institution === 'string' ? body.institution.trim() : '';
  if (!degree || !institution) {
    return NextResponse.json({ error: 'Degree and institution are required' }, { status: 400 });
  }

  const degreeId =
    typeof body.degree_id === 'string' && body.degree_id.trim() ? body.degree_id.trim() : degree;
  const location = typeof body.location === 'string' ? body.location : '';
  const period = typeof body.period === 'string' ? body.period : '';
  const gpa = typeof body.gpa === 'string' ? body.gpa : '';
  const description = typeof body.description === 'string' ? body.description : '';
  const descriptionId =
    typeof body.description_id === 'string' && body.description_id
      ? body.description_id
      : description;
  const sortOrder = body.sort_order ?? 0;
  const isActive = body.is_active ?? 1;

  db.prepare(
    `UPDATE education
     SET degree=?, degree_id=?, institution=?, location=?, period=?, gpa=?, description=?, description_id=?, sort_order=?, is_active=?
     WHERE id=?`
  ).run(
    degree,
    degreeId,
    institution,
    location,
    period,
    gpa,
    description,
    descriptionId,
    sortOrder,
    isActive,
    id
  );

  return NextResponse.json({ success: true });
}

export async function DELETE(request: NextRequest) {
  const auth = requireAuth(request);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const db = getDb();
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });

  db.prepare('DELETE FROM education WHERE id = ?').run(id);
  return NextResponse.json({ success: true });
}
