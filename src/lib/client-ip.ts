import { isIP } from 'node:net';
import type { NextRequest } from 'next/server';

export function isProxyHeaderTrustEnabled(): boolean {
  return (
    process.env.TRUST_PROXY_HEADERS === 'true' ||
    process.env.CONTACT_TRUST_PROXY_HEADERS === 'true'
  );
}

/**
 * Extracts a verified client IP only when deployment explicitly confirms that
 * the ingress proxy sanitizes forwarded headers. Returns `null` when no trusted
 * client identity is available so callers never trust spoofable headers.
 */
export function getTrustedClientIp(request: NextRequest): string | null {
  if (!isProxyHeaderTrustEnabled()) {
    return null;
  }

  const forwardedFor = request.headers.get('x-forwarded-for');
  if (forwardedFor) {
    const candidates = forwardedFor.split(',');
    const rightmost = candidates[candidates.length - 1]?.trim();
    if (rightmost && isIP(rightmost)) {
      return rightmost;
    }
  }

  const realIp = request.headers.get('x-real-ip')?.trim();
  if (realIp && isIP(realIp)) {
    return realIp;
  }

  return null;
}
