import type { NavStep } from '@btm/shared';

export function matchNavRoute(hashPath: string, routes: readonly string[]): string {
  throw new Error('not implemented');
}

export function navStepOf(hash: string, routes: readonly string[], t: number): NavStep {
  throw new Error('not implemented');
}
