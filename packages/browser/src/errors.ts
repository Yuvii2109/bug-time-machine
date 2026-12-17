import { isTraceId } from '@btm/shared';
import type { ApiCrash, ApiError } from '@btm/shared';

/** CONTRACTS 5.4 client-only messages (exact). */
export const CLIENT_MESSAGES = {
  TOO_SOON: 'You can send one report per minute. Try again shortly.',
  NETWORK: 'Could not reach the server. Try again.',
  RATE_LIMITED: 'Too many requests right now. Try again in a minute.',
  HTTP: 'Something went wrong. Try again.',
} as const;

function parsedObject(bodyText: string): Record<string, unknown> | null {
  let value: unknown;
  try {
    value = JSON.parse(bodyText);
  } catch {
    return null;
  }
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}

/** Rule 5, first match wins. */
export function errorFromBody(status: number, bodyText: string): ApiError | ApiCrash {
  const body = parsedObject(bodyText);
  if (body !== null && typeof body.code === 'string' && typeof body.message === 'string') {
    return { code: body.code, message: body.message };
  }
  if (body !== null && body.message === 'Something went wrong' && !('code' in body)) {
    return isTraceId(body.ref) ? { message: 'Something went wrong', ref: body.ref } : { message: 'Something went wrong' };
  }
  if (status === 429) return { code: 'RATE_LIMITED', message: CLIENT_MESSAGES.RATE_LIMITED };
  return { code: `HTTP_${status}`, message: CLIENT_MESSAGES.HTTP };
}
