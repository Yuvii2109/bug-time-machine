import type { DbTapeEntry, Item, KeyState, ShadowProbe } from '@btm/shared';
import type { ReplayUnknownKeyError, ReplayUnsupportedError } from './errors.ts';
import { canonical, splitPrefix } from './fake/canonical.ts';

export interface FakeTableSeed {
  dbTape: readonly DbTapeEntry[];
  probes: readonly ShadowProbe[];
}

export type PutCondition = 'none' | 'attribute_not_exists(pk)';

export class FakeTable {
  readonly assumptions: string[] = [];
  readonly writes: { table: string; item: Item }[] = [];
  fatal: ReplayUnknownKeyError | ReplayUnsupportedError | null = null;

  constructor(seed: FakeTableSeed) {
    throw new Error('not implemented');
  }

  state(table: string, key: Item): KeyState {
    throw new Error('not implemented');
  }

  get(table: string, key: Item): Item | null {
    throw new Error('not implemented');
  }

  put(table: string, item: Item, condition: PutCondition): 'written' | 'condition-failed' {
    throw new Error('not implemented');
  }

  delete(table: string, key: Item): void {
    throw new Error('not implemented');
  }
}

export function keyOf(key: Item): string {
  return JSON.stringify([key.pk ?? null, key.sk ?? null]);
}

export function familyOf(key: Item): string {
  return JSON.stringify([familyValue(key.pk ?? null), familyValue(key.sk ?? null)]);
}

export function keyLabel(key: Item): string {
  if (typeof key.pk !== 'string') {
    return '…';
  }
  return `${splitPrefix(key.pk).prefix}…`;
}

function familyValue(value: Item[string]): Item[string] {
  if (typeof value !== 'string') {
    return value;
  }
  const { prefix, rest } = splitPrefix(value);
  return `${prefix}${canonical(rest)}`;
}
