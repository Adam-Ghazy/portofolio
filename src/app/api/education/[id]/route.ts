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

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = requireAuth(request);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const db = getDb();
  const { id } = await params;

  db.prepare('DELETE FROM education WHERE id = ?').run(id);
  return NextResponse.json({ success: true });
}
