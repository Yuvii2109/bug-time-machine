import type { ApiCrash, ApiError } from '@btm/shared';

/** CONTRACTS 5.4 client-only messages (exact). */
export const CLIENT_MESSAGES = {
  TOO_SOON: 'You can send one report per minute. Try again shortly.',
  NETWORK: 'Could not reach the server. Try again.',
  RATE_LIMITED: 'Too many requests right now. Try again in a minute.',
  HTTP: 'Something went wrong. Try again.',
} as const;

export function errorFromBody(status: number, bodyText: string): ApiError | ApiCrash {
  throw new Error('not implemented');
}
