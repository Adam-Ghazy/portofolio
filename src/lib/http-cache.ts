import type { NextRequest } from 'next/server';

export function isAdminAuthRequest(request: NextRequest): boolean {
  return (
    request.cookies.has('admin_token') ||
    request.headers.has('authorization') ||
    request.nextUrl.searchParams.get('all') === '1'
  );
}

export function contentCacheHeaders(
  request: NextRequest,
  forcePrivate = false
): Record<string, string> {
  if (forcePrivate || isAdminAuthRequest(request)) {
    return {
      'Cache-Control': 'private, no-store',
      Vary: 'Cookie, Authorization',
    };
  }

  return {
    'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
    Vary: 'Cookie, Authorization',
  };
}

export const PRIVATE_NO_STORE_HEADERS: Record<string, string> = {
  'Cache-Control': 'private, no-store',
  Vary: 'Cookie, Authorization',
};
