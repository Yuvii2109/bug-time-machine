import { isTraceId } from '@btm/shared';
import type { ApiCrash, ApiError } from '@btm/shared';

export const CLIENT_MESSAGES = {
  TOO_SOON: 'You can send one report per minute. Try again shortly.',
  NETWORK: 'Could not reach the server. Try again.',
  RATE_LIMITED: 'Too many requests right now. Try again in a minute.',
  HTTP: 'Something went wrong. Try again.',
} as const;

function parseObject(raw: string): Record<string, unknown> | null {
  try {
    const parsed = JSON.parse(raw) as unknown;
    return typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

export function errorFromBody(status: number, bodyText: string): ApiError | ApiCrash {
  const obj = parseObject(bodyText);
  if (obj !== null) {
    if (typeof obj.code === 'string' && typeof obj.message === 'string') {
      return { code: obj.code, message: obj.message };
    }
    if (obj.message === 'Something went wrong' && obj.code === undefined) {
      if (typeof obj.ref === 'string' && isTraceId(obj.ref)) {
        return { message: 'Something went wrong', ref: obj.ref };
      }
      return { message: 'Something went wrong' };
    }
  }
  if (status === 429) {
    return { code: 'RATE_LIMITED', message: CLIENT_MESSAGES.RATE_LIMITED };
  }
  return { code: `HTTP_${String(status)}`, message: CLIENT_MESSAGES.HTTP };
}
