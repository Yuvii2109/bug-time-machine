import type { Capsule, Item, JsonValue, PropertyId } from '@btm/shared';
import { NAMES_PER_FLIP } from '@btm/shared';
import { refake, splitPrefix } from '@btm/replay';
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

// A-T20 rule 4: each hinted attribute the row lacks (hint order), then the removed one.
export function statePropertiesOf(item: Item, prefix: string, removed: string | null): PropertyId[] {
  const properties = Object.keys(STATE_HINTS[prefix] ?? {})
    .filter((attribute) => !Object.hasOwn(item, attribute))
    .map((attribute) => `missing:${attribute}`);
  if (removed !== null && !properties.includes(`missing:${removed}`)) properties.push(`missing:${removed}`);
  return properties;
}

// A-T20 rule 6: add rows first, then remove rows (never pk or sk), each for names 1..NAMES_PER_FLIP.
export function stateVariants(capsule: Capsule, target: StateTarget): Variant[] {
  const { i, prefix } = target;
  const item0 = tapeItemOf(capsule, i);
  if (item0 === null) return [];
  const variants: Variant[] = [];

  for (const [attribute, values] of Object.entries(STATE_HINTS[prefix] ?? {})) {
    if (Object.hasOwn(item0, attribute)) continue;
    for (const value of values) {
      const param = `${attribute} = ${JSON.stringify(value)}`;
      variants.push(...namedVariants(capsule, i, 'add-attribute', `Add ${param}`, param, (item) => {
        item[attribute] = structuredClone(value);
        return statePropertiesOf(item, prefix, null);
      }));
    }
  }

  // Default sort (code-unit order), so DynamoDB's attribute order does not matter.
  const attributes = Object.keys(item0).filter((attribute) => attribute !== 'pk' && attribute !== 'sk').sort();
  for (const attribute of attributes) {
    variants.push(...namedVariants(capsule, i, 'remove-attribute', `Remove ${attribute}`, attribute, (item) => {
      delete item[attribute];
      return statePropertiesOf(item, prefix, attribute);
    }));
  }
  return variants;
}

// The change runs on the tape item of a clone of refake(capsule, n), after refake, so the stand-in
// copies cannot put a removed attribute back. input.Key is never changed.
function namedVariants(
  capsule: Capsule,
  i: number,
  flip: 'add-attribute' | 'remove-attribute',
  label: string,
  param: string,
  change: (item: Item) => PropertyId[],
): Variant[] {
  const variants: Variant[] = [];
  for (let name = 1; name <= NAMES_PER_FLIP; name += 1) {
    const copy = structuredClone(refake(capsule, name));
    const item = tapeItemOf(copy, i);
    if (item === null) continue;
    const properties = change(item);
    variants.push({ flip, group: 'state', label, casing: null, param, name, applicable: true, capsule: copy, properties });
  }
  return variants;
}

function tapeItemOf(capsule: Capsule, i: number): Item | null {
  const outcome = capsule.dbTape[i]?.outcome;
  return outcome?.kind === 'found' ? outcome.item : null;
}
