import { GetCommand } from '@aws-sdk/lib-dynamodb';
import type { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import { KEY_PREFIX_RE, PROBES_MAX } from '@btm/shared';
import type { Item, JsonValue, ProbeOperator, ProbeRule, ShadowProbe, WithTimeMachineOptions } from '@btm/shared';
import { btmDocumentClient } from './capsule-writer.ts';
import type { RawDbCall } from './context.ts';

/** CONTRACTS 4.2 probes.ts rule 2: the re-spellings of the part after the key prefix, in this order. */
const OPERATORS: readonly (readonly [ProbeOperator, (rest: string) => string])[] = [
  ['lower', (rest) => rest.toLowerCase()],
  ['trim', (rest) => rest.trim()],
  ['nfc', (rest) => rest.normalize('NFC')],
  ['canonical', (rest) => rest.normalize('NFC').trim().toLowerCase()],
];

interface Candidate {
  operator: ProbeOperator;
  key: Item;
}

function isItem(value: JsonValue | undefined): value is Item {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Rules 1 to 3: the original key with only the key attribute re-spelled, one per new spelling; [] when the key value is not a string. */
function candidatesOf(call: RawDbCall, rule: ProbeRule): Candidate[] {
  const key = call.input.Key;
  if (!isItem(key)) return [];
  const original = key[rule.keyAttribute];
  if (typeof original !== 'string') return [];
  const prefix = KEY_PREFIX_RE.exec(original)?.[0] ?? '';
  const rest = original.slice(prefix.length);
  const seen = new Set([original]);
  const candidates: Candidate[] = [];
  for (const [operator, respell] of OPERATORS) {
    const value = prefix + respell(rest);
    if (seen.has(value)) continue;
    seen.add(value);
    candidates.push({ operator, key: { ...key, [rule.keyAttribute]: value } });
  }
  return candidates;
}

/** Rule 5: the declared attributes of the item the table returned, nothing else. */
function declaredOnly(item: Record<string, unknown>, attributes: readonly string[]): Item {
  const kept: Record<string, unknown> = {};
  for (const attribute of attributes) {
    if (Object.hasOwn(item, attribute)) kept[attribute] = item[attribute];
  }
  return kept as Item;
}

/** Rule 4: one GetItem on BTM's own client, projected to the declared attributes, eventually consistent. */
async function probeOnce(doc: DynamoDBDocumentClient, tableName: string, key: Item, attributes: readonly string[]): Promise<Item | null> {
  const names = Object.fromEntries(attributes.map((attribute, index) => [`#a${index}`, attribute]));
  const output = await doc.send(
    new GetCommand({ TableName: tableName, Key: key, ProjectionExpression: Object.keys(names).join(', '), ExpressionAttributeNames: names, ConsistentRead: false }),
  );
  const item: unknown = output.Item;
  return isRecord(item) ? declaredOnly(item, attributes) : null;
}

/**
 * CONTRACTS 4.2 probes.ts: re-spells the key of each GetItem that missed and reads it with BTM's own client, which is never
 * instrumented, so probes never enter the tape. Values are RAW; fakeCapsule fakes them. Probes run one at a time, in call and
 * candidate order, so the PROBES_MAX cut is exact; a probe that throws still counts toward it and is not recorded.
 */
export async function runProbes(calls: readonly RawDbCall[], options: WithTimeMachineOptions, doc?: DynamoDBDocumentClient): Promise<ShadowProbe[]> {
  const probes: ShadowProbe[] = [];
  const rules = options.probes ?? [];
  let sent = 0;
  for (const [ofCall, call] of calls.entries()) {
    if (call.op !== 'GetItem' || call.outcome.kind !== 'not-found') continue;
    const rule = rules.find((candidate) => candidate.table === call.table);
    if (rule === undefined) continue;
    const tableName = options.tables[rule.table];
    if (tableName === undefined) continue;
    for (const { operator, key } of candidatesOf(call, rule)) {
      if (sent >= PROBES_MAX) return probes;
      sent += 1;
      let item: Item | null;
      try {
        item = await probeOnce(doc ?? btmDocumentClient(), tableName, key, rule.attributes);
      } catch {
        continue;
      }
      probes.push({ ofCall, operator, table: rule.table, key, found: item !== null, item });
    }
  }
  return probes;
}
