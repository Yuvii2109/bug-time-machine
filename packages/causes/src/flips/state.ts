import type { Capsule, Item, JsonValue, PropertyId } from '@btm/shared';
import { splitPrefix } from '@btm/replay';
import type { Variant } from '../variants.ts';

// Internal choice (Sachin's; not in CONTRACTS, A-T20 rule 1): app knowledge inside the engine.
// Key prefix → attribute → the values a state flip adds when the stored row lacks that attribute.
export const STATE_HINTS: Readonly<Record<string, Readonly<Record<string, readonly JsonValue[]>>>> = {
  'USER#': { vehicles: [[], [{ type: 'car', slot: 'B-12' }]] },
};

export interface StateTarget { i: number; prefix: string }

// A-T20 rule 2: the first GetItem that found a row whose pk prefix has hints.
export function stateTarget(capsule: Capsule): StateTarget | null {
  for (const [i, entry] of capsule.dbTape.entries()) {
    if (entry.op !== 'GetItem' || entry.outcome.kind !== 'found') continue;
    const pk = entry.outcome.item.pk;
    if (typeof pk !== 'string') continue;
    const { prefix } = splitPrefix(pk);
    if (Object.hasOwn(STATE_HINTS, prefix)) return { i, prefix };
  }
  return null;
}

export function statePropertiesOf(item: Item, prefix: string, removed: string | null): PropertyId[] {
  throw new Error('not implemented');
}

export function stateVariants(capsule: Capsule, target: StateTarget): Variant[] {
  throw new Error('not implemented');
}
