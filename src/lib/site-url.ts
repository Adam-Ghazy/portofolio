const DEFAULT_PORTFOLIO_SITE_URL = 'https://portfolio.mtex.my.id';

export function getSiteUrl(): string {
  // Dynamic lookup prevents Next.js from freezing NEXT_PUBLIC_SITE_URL at build time
  // when a different runtime SITE_URL / NEXT_PUBLIC_SITE_URL is configured.
  const env = process.env;
  const raw = (env['SITE_URL'] || env['NEXT_PUBLIC_SITE_URL'] || '').trim();
  if (!raw) return DEFAULT_PORTFOLIO_SITE_URL;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.origin;
    }
  } catch {
    // Fall back to default portfolio origin
  }
  return DEFAULT_PORTFOLIO_SITE_URL;
}

export function buildAbsoluteUrl(pathname: string): string {
  const base = getSiteUrl();
  const normalizedPath = pathname.startsWith('/') ? pathname : `/${pathname}`;
  return `${base}${normalizedPath}`;
}
