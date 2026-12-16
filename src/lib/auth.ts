import { NextRequest } from 'next/server';
import jwt from 'jsonwebtoken';
import { getJwtSecret } from './jwt-secret';

export interface AuthToken {
  id: number;
  username: string;
  iat: number;
  exp: number;
}

export function verifyToken(token: string): AuthToken | null {
  const secret = getJwtSecret();
  if (!secret) return null;

  try {
    return jwt.verify(token, secret) as AuthToken;
  } catch {
    return null;
  }
}

export function getTokenFromRequest(request: NextRequest): string | null {
  const cookieToken = request.cookies.get('admin_token')?.value;
  if (cookieToken) return cookieToken;

  const authHeader = request.headers.get('Authorization');
  if (authHeader?.startsWith('Bearer ')) {
    return authHeader.substring(7);
  }

  return null;
}

export function requireAuth(request: NextRequest): AuthToken | null {
  const token = getTokenFromRequest(request);
  if (!token) return null;
  return verifyToken(token);
}
