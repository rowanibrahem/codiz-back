import { env } from '../config/env';
import { AppError } from '../middleware/errorHandler';

export interface AiGatewayModel {
  id: string;
  enabled?: boolean;
  unavailable_reason?: string;
  [key: string]: unknown;
}

function getAiGatewayConfig() {
  if (!env.NEON_AI_GATEWAY_BASE_URL || !env.NEON_AI_GATEWAY_TOKEN) {
    throw new AppError(
      500,
      'NEON_AI_GATEWAY_BASE_URL or NEON_AI_GATEWAY_TOKEN is not configured',
      'AI_GATEWAY_NOT_CONFIGURED'
    );
  }
  return {
    baseUrl: env.NEON_AI_GATEWAY_BASE_URL.replace(/\/$/, ''),
    token: env.NEON_AI_GATEWAY_TOKEN,
  };
}

export async function listAiModels(): Promise<{
  ok: boolean;
  totalModels: number;
  enabledModels: number;
  sampleModels: AiGatewayModel[];
}> {
  const { baseUrl, token } = getAiGatewayConfig();
  const res = await fetch(`${baseUrl}/v1/models`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`AI Gateway /v1/models failed (${res.status}): ${text}`);
  }

  const body = (await res.json()) as { data?: AiGatewayModel[] };
  const models = Array.isArray(body.data) ? body.data : [];
  const enabledModels = models.filter((m) => m.enabled !== false).length;

  return {
    ok: true,
    totalModels: models.length,
    enabledModels,
    sampleModels: models.slice(0, 3),
  };
}

export async function chatCompletion(input: {
  model: string;
  messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>;
}) {
  const { baseUrl, token } = getAiGatewayConfig();
  const res = await fetch(`${baseUrl}/v1/chat/completions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(input),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new AppError(res.status, 'AI Gateway completion failed', 'AI_GATEWAY_ERROR', data);
  }
  return data;
}
