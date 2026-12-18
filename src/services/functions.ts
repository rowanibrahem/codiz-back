import { env } from '../config/env';
import { AppError } from '../middleware/errorHandler';

export function getNeonFunctionUrl(slug: string): string {
  if (!env.NEON_BRANCH_ID || !env.NEON_FUNCTION_HOST_SUFFIX) {
    throw new AppError(
      500,
      'NEON_BRANCH_ID or NEON_FUNCTION_HOST_SUFFIX is not configured',
      'FUNCTIONS_NOT_CONFIGURED'
    );
  }
  const suffix = env.NEON_FUNCTION_HOST_SUFFIX.startsWith('.')
    ? env.NEON_FUNCTION_HOST_SUFFIX
    : `.${env.NEON_FUNCTION_HOST_SUFFIX}`;
  return `https://${env.NEON_BRANCH_ID}-${slug}${suffix}/`;
}

export async function invokeNeonFunction(slug: string, init?: RequestInit): Promise<{
  ok: boolean;
  status: number;
  url: string;
  body: string;
}> {
  const url = getNeonFunctionUrl(slug);
  const res = await fetch(url, init);
  const body = await res.text();

  return {
    ok: res.ok,
    status: res.status,
    url,
    body,
  };
}
