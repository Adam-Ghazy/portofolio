const DISALLOWED_SECRETS = new Set([
  'portfolio-secret-key-change-in-production',
  'your-super-secret-jwt-key-change-this-in-production',
  'changeme',
  'secret',
]);

const MIN_SECRET_LENGTH = 32;

export function getJwtSecret(): string | null {
  const raw = process.env.JWT_SECRET?.trim() ?? '';
  if (!raw || raw.length < MIN_SECRET_LENGTH) {
    return null;
  }
  if (DISALLOWED_SECRETS.has(raw)) {
    return null;
  }
  return raw;
}

export function requireJwtSecret(): string {
  const secret = getJwtSecret();
  if (!secret) {
    throw new Error(
      `JWT_SECRET must be explicitly configured with a non-placeholder value of at least ${MIN_SECRET_LENGTH} characters.`
    );
  }
  return secret;
}

export function getJwtSecretBytes(): Uint8Array | null {
  const secret = getJwtSecret();
  if (!secret) return null;
  return new TextEncoder().encode(secret);
}
