import type { ClickStep } from '@btm/shared';
import type { TargetSource } from './targets.ts';

export const CLICK_SELECTOR = 'button, a, [role=button], input[type=submit], input[type=checkbox]';
export const IGNORE_ATTRIBUTE = 'data-btm-ignore';

export function clickStepOf(el: TargetSource, t: number): ClickStep {
  throw new Error('not implemented');
}
