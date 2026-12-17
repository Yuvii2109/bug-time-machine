import type { DbTapeEntry, Item, JsonValue, KeyState, ShadowProbe } from '@btm/shared';
import { ReplayUnknownKeyError } from './errors.ts';
import type { ReplayUnsupportedError } from './errors.ts';
import { canonical, splitPrefix } from './fake/canonical.ts';

export interface FakeTableSeed {
  dbTape: readonly DbTapeEntry[];
  probes: readonly ShadowProbe[];
}

export type PutCondition = 'none' | 'attribute_not_exists(pk)';

type Fact = { state: 'row'; item: Item } | { state: 'absent' };

export class FakeTable {
  readonly assumptions: string[] = [];
  readonly writes: { table: string; item: Item }[] = [];
  fatal: ReplayUnknownKeyError | ReplayUnsupportedError | null = null;
  private readonly facts = new Map<string, Map<string, Fact>>();
  private readonly knownFamilies = new Map<string, Set<string>>();
  private readonly assumptionKeys = new Set<string>();

  constructor(seed: FakeTableSeed) {
    for (const entry of seed.dbTape) {
      this.seedTapeEntry(entry);
    }
    for (const probe of seed.probes) {
      this.seedProbe(probe);
    }
  }

  state(table: string, key: Item): KeyState {
    return this.facts.get(table)?.get(keyOf(key))?.state ?? 'unknown';
  }

  private seedTapeEntry(entry: DbTapeEntry): void {
    const key = entry.op === 'GetItem'
      ? itemFrom(entry.input, 'Key')
      : entry.op === 'PutItem'
        ? itemFrom(entry.input, 'Item')
        : null;
    if (key === null) {
      return;
    }

    if (entry.op === 'GetItem') {
      if (entry.outcome.kind === 'found') {
        this.teach(entry.table, key, { state: 'row', item: structuredClone(entry.outcome.item) });
      } else if (entry.outcome.kind === 'not-found') {
        this.teach(entry.table, key, { state: 'absent' });
      }
      return;
    }

    if (entry.op === 'PutItem' && entry.input.ConditionExpression === 'attribute_not_exists(pk)') {
      if (entry.outcome.kind === 'written') {
        this.teach(entry.table, key, { state: 'absent' });
      } else if (
        entry.outcome.kind === 'error'
        && entry.outcome.name === 'ConditionalCheckFailedException'
      ) {
        this.teach(entry.table, key, { state: 'row', item: keyAttributes(key) });
      }
    }
  }

  private seedProbe(probe: ShadowProbe): void {
    if (!probe.found) {
      this.teach(probe.table, probe.key, { state: 'absent' });
      return;
    }
    if (probe.item !== null) {
      this.teach(probe.table, probe.key, { state: 'row', item: structuredClone(probe.item) });
    }
  }

  private teach(table: string, key: Item, fact: Fact): void {
    let tableFacts = this.facts.get(table);
    if (tableFacts === undefined) {
      tableFacts = new Map<string, Fact>();
      this.facts.set(table, tableFacts);
    }
    const keyText = keyOf(key);
    if (!tableFacts.has(keyText)) {
      tableFacts.set(keyText, fact);
    }
    this.rememberFamily(table, key);
  }

  private store(table: string, key: Item, fact: Fact): void {
    let tableFacts = this.facts.get(table);
    if (tableFacts === undefined) {
      tableFacts = new Map<string, Fact>();
      this.facts.set(table, tableFacts);
    }
    tableFacts.set(keyOf(key), fact);
    this.rememberFamily(table, key);
  }

  private rememberFamily(table: string, key: Item): void {
    let tableFamilies = this.knownFamilies.get(table);
    if (tableFamilies === undefined) {
      tableFamilies = new Set<string>();
      this.knownFamilies.set(table, tableFamilies);
    }
    tableFamilies.add(familyOf(key));
  }

  private addAssumption(rule: string, table: string, key: Item, assumption: string): void {
    const assumptionKey = `${rule}:${table}:${keyOf(key)}`;
    if (!this.assumptionKeys.has(assumptionKey)) {
      this.assumptionKeys.add(assumptionKey);
      this.assumptions.push(assumption);
    }
  }

  get(table: string, key: Item): Item | null {
    const keyText = keyOf(key);
    const fact = this.facts.get(table)?.get(keyText);
    if (fact?.state === 'row') {
      return structuredClone(fact.item);
    }
    if (fact?.state === 'absent') {
      return null;
    }

    if (this.knownFamilies.get(table)?.has(familyOf(key)) === true) {
      const assumption = `${table}: assumed no row for ${keyLabel(key)} (another spelling of a key the capture saw)`;
      this.addAssumption('read-family', table, key, assumption);
      return null;
    }

    const error = new ReplayUnknownKeyError(table, keyLabel(key));
    this.fatal = error;
    throw error;
  }

  put(table: string, item: Item, condition: PutCondition): 'written' | 'condition-failed' {
    const keyText = keyOf(item);
    const current = this.facts.get(table)?.get(keyText);
    if (condition === 'attribute_not_exists(pk)' && current?.state === 'row') {
      return 'condition-failed';
    }

    if (condition === 'attribute_not_exists(pk)' && current === undefined) {
      this.addAssumption(
        'put-if-absent',
        table,
        item,
        `${table}: assumed no row for ${keyLabel(item)} (put-if-absent on a key the capture never saw)`,
      );
    }
    this.store(table, item, { state: 'row', item: structuredClone(item) });
    this.writes.push({ table, item: structuredClone(item) });
    return 'written';
  }

  delete(table: string, key: Item): void {
    this.store(table, key, { state: 'absent' });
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

function isItem(value: JsonValue | undefined): value is Item {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function itemFrom(input: { [key: string]: JsonValue }, name: string): Item | null {
  const value = input[name];
  return isItem(value) ? value : null;
}

function keyAttributes(item: Item): Item {
  const key: Item = {};
  if (item.pk !== undefined) {
    key.pk = item.pk;
  }
  if (item.sk !== undefined) {
    key.sk = item.sk;
  }
  return key;
}
