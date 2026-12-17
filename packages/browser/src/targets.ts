import type { Target } from '@btm/shared';

export interface TargetSource { readonly tagName: string; getAttribute(name: string): string | null }

export function targetOf(el: TargetSource): Target {
  throw new Error('not implemented');
}
