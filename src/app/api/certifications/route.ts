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
  const certs = db
    .prepare(
      includeInactive
        ? 'SELECT * FROM certifications ORDER BY sort_order, id'
        : 'SELECT * FROM certifications WHERE is_active = 1 ORDER BY sort_order, id'
    )
    .all();

  return NextResponse.json(certs, { headers: publicCacheHeaders(request) });
}

export async function POST(request: NextRequest) {
  const auth = requireAuth(request);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const db = getDb();
  const body = await request.json();

  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const issuer = typeof body.issuer === 'string' ? body.issuer.trim() : '';
  if (!title || !issuer) {
    return NextResponse.json({ error: 'Title and issuer are required' }, { status: 400 });
  }

  const titleId =
    typeof body.title_id === 'string' && body.title_id.trim() ? body.title_id.trim() : title;
  const location = typeof body.location === 'string' ? body.location : '';
  const issueDate = typeof body.issue_date === 'string' ? body.issue_date : '';
  const credentialInfo = typeof body.credential_info === 'string' ? body.credential_info : '';
  const credentialInfoId =
    typeof body.credential_info_id === 'string' && body.credential_info_id
      ? body.credential_info_id
      : credentialInfo;
  const sortOrder = body.sort_order ?? 0;
  const isActive = body.is_active ?? 1;

  const result = db
    .prepare(
      `INSERT INTO certifications (title, title_id, issuer, location, issue_date, credential_info, credential_info_id, sort_order, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      title,
      titleId,
      issuer,
      location,
      issueDate,
      credentialInfo,
      credentialInfoId,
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

  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const issuer = typeof body.issuer === 'string' ? body.issuer.trim() : '';
  if (!title || !issuer) {
    return NextResponse.json({ error: 'Title and issuer are required' }, { status: 400 });
  }

  const titleId =
    typeof body.title_id === 'string' && body.title_id.trim() ? body.title_id.trim() : title;
  const location = typeof body.location === 'string' ? body.location : '';
  const issueDate = typeof body.issue_date === 'string' ? body.issue_date : '';
  const credentialInfo = typeof body.credential_info === 'string' ? body.credential_info : '';
  const credentialInfoId =
    typeof body.credential_info_id === 'string' && body.credential_info_id
      ? body.credential_info_id
      : credentialInfo;
  const sortOrder = body.sort_order ?? 0;
  const isActive = body.is_active ?? 1;

  db.prepare(
    `UPDATE certifications
     SET title=?, title_id=?, issuer=?, location=?, issue_date=?, credential_info=?, credential_info_id=?, sort_order=?, is_active=?
     WHERE id=?`
  ).run(
    title,
    titleId,
    issuer,
    location,
    issueDate,
    credentialInfo,
    credentialInfoId,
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

  db.prepare('DELETE FROM certifications WHERE id = ?').run(id);
  return NextResponse.json({ success: true });
}
