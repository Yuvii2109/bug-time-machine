import type { RouteKey, WithTimeMachineOptions } from '@btm/shared';

export function isKeepRecent(routeKey: RouteKey, options: WithTimeMachineOptions): boolean {
  throw new Error('not implemented');
}

export function pendingTimes(timeEpochMs: number): { expiresAt: number; hiddenAfter: number } {
  throw new Error('not implemented');
}
