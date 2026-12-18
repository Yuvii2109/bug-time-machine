import { PENDING_TTL_SECONDS, PENDING_VISIBLE_SECONDS } from '@btm/shared';
import type { RouteKey, WithTimeMachineOptions } from '@btm/shared';

/** CONTRACTS 4.2 pending.ts: a successful request on this route keeps a hidden pending capsule. */
export function isKeepRecent(routeKey: RouteKey, options: WithTimeMachineOptions): boolean {
  return options.keepRecent?.includes(routeKey) ?? false;
}

/** The pending capsule's expiry and visibility end, in whole epoch seconds, from the request instant in milliseconds. */
export function pendingTimes(timeEpochMs: number): { expiresAt: number; hiddenAfter: number } {
  const seconds = Math.floor(timeEpochMs / 1000);
  return { expiresAt: seconds + PENDING_TTL_SECONDS, hiddenAfter: seconds + PENDING_VISIBLE_SECONDS };
}
