import { NextRequest, NextResponse } from 'next/server';
import getDb, { MIN_ADMIN_PASSWORD_LENGTH } from '@/lib/db';
import bcrypt from 'bcryptjs';
import { requireAuth } from '@/lib/auth';
import { PRIVATE_NO_STORE_HEADERS } from '@/lib/http-cache';

const DISALLOWED_PASSWORDS = new Set([
  'admin123',
  'password',
  '123456',
  '12345678',
  'admin',
  'changeme',
]);

export async function POST(request: NextRequest) {
  const auth = requireAuth(request);
  if (!auth) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: PRIVATE_NO_STORE_HEADERS });
  }

  const db = getDb();
  const { currentPassword, newPassword } = await request.json();

  if (typeof currentPassword !== 'string' || typeof newPassword !== 'string' || !currentPassword || !newPassword) {
    return NextResponse.json(
      { error: 'Both passwords required' },
      { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
    );
  }

  if (newPassword.length < MIN_ADMIN_PASSWORD_LENGTH) {
    return NextResponse.json(
      { error: `Password must be at least ${MIN_ADMIN_PASSWORD_LENGTH} characters` },
      { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
    );
  }

  if (DISALLOWED_PASSWORDS.has(newPassword.toLowerCase())) {
    return NextResponse.json(
      { error: 'Please choose a stronger password' },
      { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
    );
  }

  const user = db
    .prepare('SELECT id, password_hash FROM admin_users WHERE id = ?')
    .get(auth.id) as { id: number; password_hash: string } | undefined;
  if (!user) {
    return NextResponse.json({ error: 'User not found' }, { status: 404, headers: PRIVATE_NO_STORE_HEADERS });
  }

  const valid = await bcrypt.compare(currentPassword, user.password_hash);
  if (!valid) {
    return NextResponse.json(
      { error: 'Current password is incorrect' },
      { status: 401, headers: PRIVATE_NO_STORE_HEADERS }
    );
  }

  const newHash = await bcrypt.hash(newPassword, 12);
  db.prepare('UPDATE admin_users SET password_hash = ? WHERE id = ?').run(newHash, auth.id);

  return NextResponse.json({ success: true }, { headers: PRIVATE_NO_STORE_HEADERS });
}
