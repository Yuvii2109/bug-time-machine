import type { Capsule, Item, JsonValue, PropertyId } from '@btm/shared';
import type { Variant } from '../variants.ts';

export const STATE_HINTS: Readonly<Record<string, Readonly<Record<string, readonly JsonValue[]>>>> = {};

export interface StateTarget { i: number; prefix: string }

export function stateTarget(capsule: Capsule): StateTarget | null {
  throw new Error('not implemented');
}

export function statePropertiesOf(item: Item, prefix: string, removed: string | null): PropertyId[] {
  throw new Error('not implemented');
}

export function stateVariants(capsule: Capsule, target: StateTarget): Variant[] {
  throw new Error('not implemented');
}
