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

  const company = typeof body.company === 'string' ? body.company.trim() : '';
  const position = typeof body.position === 'string' ? body.position.trim() : '';
  if (!company || !position) {
    return NextResponse.json({ error: 'Company and position are required' }, { status: 400 });
  }

  const positionId =
    typeof body.position_id === 'string' && body.position_id.trim()
      ? body.position_id.trim()
      : position;
  const program = typeof body.program === 'string' ? body.program : '';
  const programId =
    typeof body.program_id === 'string' && body.program_id ? body.program_id : program;
  const location = typeof body.location === 'string' ? body.location : '';
  const period = typeof body.period === 'string' ? body.period : '';
  const description = typeof body.description === 'string' ? body.description : '';
  const descriptionId =
    typeof body.description_id === 'string' && body.description_id
      ? body.description_id
      : description;
  const systemsStr =
    typeof body.systems === 'string' ? body.systems : JSON.stringify(body.systems || []);
  const systemsIdStr =
    typeof body.systems_id === 'string' && body.systems_id.trim()
      ? body.systems_id
      : Array.isArray(body.systems_id) && body.systems_id.length > 0
        ? JSON.stringify(body.systems_id)
        : systemsStr;
  const technologies = typeof body.technologies === 'string' ? body.technologies : '';
  const collaboration = typeof body.collaboration === 'string' ? body.collaboration : '';
  const collaborationId =
    typeof body.collaboration_id === 'string' && body.collaboration_id
      ? body.collaboration_id
      : collaboration;
  const sortOrder = body.sort_order ?? 0;
  const isActive = body.is_active ?? 1;

  db.prepare(
    `UPDATE experiences
     SET company=?, position=?, position_id=?, program=?, program_id=?, location=?, period=?,
         description=?, description_id=?, systems=?, systems_id=?, technologies=?,
         collaboration=?, collaboration_id=?, sort_order=?, is_active=?, updated_at=CURRENT_TIMESTAMP
     WHERE id=?`
  ).run(
    company,
    position,
    positionId,
    program,
    programId,
    location,
    period,
    description,
    descriptionId,
    systemsStr,
    systemsIdStr,
    technologies,
    collaboration,
    collaborationId,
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

  db.prepare('DELETE FROM experiences WHERE id = ?').run(id);
  return NextResponse.json({ success: true });
}
