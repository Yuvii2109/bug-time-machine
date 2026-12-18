// npm run seed -- [--stack <name>]   (docs/CONTRACTS.md section 7.4; PLAN-Y Y-T14)
// Seeds Darwaza's two fictional residents (SEED_ITEMS) into the stack's AppTable, so bug #4 can be shown.
// One put-item per item, no condition: a re-run overwrites the same two items.
import { SEED_ITEMS } from '@darwaza/api/seed';
import { accountGuard, fail, loadEnvLocal, run, stackFrom, stackOutputs } from './guard.ts';

const PREFIX = 'seed';

type AttributeValue =
  | { S: string }
  | { N: string }
  | { BOOL: boolean }
  | { L: AttributeValue[] }
  | { M: Record<string, AttributeValue> };

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const proto: unknown = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function mapOf(entries: Record<string, unknown>): Record<string, AttributeValue> {
  return Object.fromEntries(Object.entries(entries).map(([k, v]) => [k, toAttributeValue(v)]));
}

function toAttributeValue(value: unknown): AttributeValue {
  if (typeof value === 'string') return { S: value };
  if (typeof value === 'number' && Number.isFinite(value)) return { N: String(value) };
  if (typeof value === 'boolean') return { BOOL: value };
  if (Array.isArray(value)) return { L: value.map((element: unknown) => toAttributeValue(element)) };
  if (isPlainObject(value)) return { M: mapOf(value) };
  fail(PREFIX, 'unsupported value in SEED_ITEMS');
}

const argv = process.argv.slice(2);
loadEnvLocal(PREFIX);
const stack = stackFrom(argv, PREFIX);
accountGuard(PREFIX);
let outputs: Record<string, string>;
try {
  outputs = stackOutputs(stack);
} catch {
  fail(PREFIX, `cannot read the outputs of ${stack}`);
}
const table = outputs['AppTableName'];
if (table === undefined) fail(PREFIX, `${stack} has no AppTableName output`);

for (const item of SEED_ITEMS) {
  try {
    run('aws', ['dynamodb', 'put-item', '--profile', 'btm', '--table-name', table, '--item', JSON.stringify(mapOf(item))]);
  } catch {
    fail(PREFIX, `cannot write a seed item to ${table}; see the output above`);
  }
}
console.log(`Seeded ${SEED_ITEMS.length} fictional residents`);
