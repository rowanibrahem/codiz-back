import { createRemoteJWKSet, jwtVerify } from 'jose';
import { env } from '../config/env';
import { AppError } from '../middleware/errorHandler';

let jwksClient: ReturnType<typeof createRemoteJWKSet> | null = null;

function getJwks() {
  if (!env.NEON_AUTH_JWKS_URL) {
    throw new AppError(500, 'NEON_AUTH_JWKS_URL is not configured', 'NEON_AUTH_NOT_CONFIGURED');
  }
  if (!jwksClient) {
    jwksClient = createRemoteJWKSet(new URL(env.NEON_AUTH_JWKS_URL));
  }
  return jwksClient;
}

export async function verifyNeonAuthToken(token: string) {
  const jwks = getJwks();
  const { payload } = await jwtVerify(token, jwks, {
    issuer: env.NEON_AUTH_BASE_URL ? new URL(env.NEON_AUTH_BASE_URL).origin : undefined,
  });
  return payload;
}

export async function checkNeonAuthConnection(): Promise<{
  ok: boolean;
  baseUrl?: string;
  jwksKeysCount: number;
}> {
  if (!env.NEON_AUTH_JWKS_URL) {
    return { ok: false, jwksKeysCount: 0 };
  }

  const res = await fetch(env.NEON_AUTH_JWKS_URL);
  if (!res.ok) {
    throw new Error(`Neon Auth JWKS responded with status ${res.status}`);
  }
  const body = (await res.json()) as { keys?: unknown[] };
  return {
    ok: true,
    baseUrl: env.NEON_AUTH_BASE_URL,
    jwksKeysCount: Array.isArray(body.keys) ? body.keys.length : 0,
  };
}
