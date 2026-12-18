// npm run canary -- [--stack <name>]   (docs/CONTRACTS.md section 7.4; PLAN-Y Y-T10b rule 4)
// Counts typed values that must never be stored: in every log group of the stack (read with --unmask) and in BtmTable.
// It prints counts only, never the matching text.
import { execFileSync } from 'node:child_process';
import { accountGuard, fail, loadEnvLocal, stackFrom, stackOutputs } from './guard.ts';

const PREFIX = 'canary';
const NEEDLES: readonly string[] = [
  'Tanvi', 'tanvi', 'Rathod', 'rathod', 'Outlook.com', 'outlook.com', 'Test.User', 'test.user',
  'mailinator', 'राहुल', 'शर्मा', 'Mañas', 'सुनीता', '98765 43210',
];
const CONTROL_SUFFIX = '-ControlFn';
const CONTROL_ADDRESS = 'control.user@example.com';
const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_BUFFER = 256 * 1024 * 1024;

interface FilterLogEventsOutput {
  events?: { message?: string }[];
}
interface AttributeValue {
  S?: string;
  SS?: string[];
  L?: AttributeValue[];
  M?: Record<string, AttributeValue>;
}
interface ScanOutput {
  Items?: Record<string, AttributeValue>[];
}

/**
 * An aws call whose output stays in memory. Its stderr is discarded, not shown: an AccessDenied message names the
 * caller's ARN, which holds the account id (R37). A failure throws; the caller prints a fixed message.
 */
function awsQuiet(args: readonly string[]): string {
  return execFileSync('aws', [...args], { encoding: 'utf8', maxBuffer: MAX_BUFFER, stdio: ['ignore', 'pipe', 'pipe'] });
}

function countNeedles(texts: readonly string[], counts: Map<string, number>): void {
  for (const needle of NEEDLES) {
    const n = texts.filter((text) => text.includes(needle)).length;
    if (n > 0) counts.set(needle, (counts.get(needle) ?? 0) + n);
  }
}

/** Step 4: the messages of the last 24 hours of one log group, unmasked. */
function messagesOf(group: string, startTime: number): string[] {
  let json: string;
  try {
    json = awsQuiet([
      'logs', 'filter-log-events', '--profile', 'btm', '--log-group-name', group,
      '--start-time', String(startTime), '--unmask', '--output', 'json',
    ]);
  } catch {
    fail(PREFIX, `cannot read ${group} with --unmask; the btm role needs logs:Unmask`);
  }
  const output = JSON.parse(json) as FilterLogEventsOutput;
  return (output.events ?? []).map((event) => event.message ?? '');
}

/** Step 5: every S value of an item, at any depth (inside M and L, and the members of SS). */
function stringsOf(value: AttributeValue, out: string[]): void {
  if (typeof value.S === 'string') out.push(value.S);
  for (const member of value.SS ?? []) out.push(member);
  for (const element of value.L ?? []) stringsOf(element, out);
  for (const field of Object.values(value.M ?? {})) stringsOf(field, out);
}

// 1. .env.local, stack, account
const argv = process.argv.slice(2);
loadEnvLocal(PREFIX);
const stack = stackFrom(argv, PREFIX);
accountGuard(PREFIX);

// 2. the stack's log groups
let groups: string[];
try {
  groups = JSON.parse(awsQuiet([
    'cloudformation', 'describe-stack-resources', '--profile', 'btm', '--stack-name', stack,
    '--query', "StackResources[?ResourceType=='AWS::Logs::LogGroup'].PhysicalResourceId", '--output', 'json',
  ])) as string[];
} catch {
  fail(PREFIX, `cannot list the log groups of ${stack}`);
}

const startTime = Date.now() - DAY_MS;
const hits: { where: string; needle: string; count: number }[] = [];
const controlGroups = groups.filter((group) => group.endsWith(CONTROL_SUFFIX));

// 3. and 4. every log group except ControlFn's
for (const group of groups.filter((name) => !name.endsWith(CONTROL_SUFFIX))) {
  const counts = new Map<string, number>();
  countNeedles(messagesOf(group, startTime), counts);
  for (const [needle, count] of counts) hits.push({ where: group, needle, count });
}

// 5. BtmTable, without the PLAYGROUND cards (their fixed tryIt texts hold needles on purpose)
let outputs: Record<string, string>;
try {
  outputs = stackOutputs(stack);
} catch {
  fail(PREFIX, `cannot read the outputs of ${stack}`);
}
const table = outputs['BtmTableName'];
if (table === undefined) fail(PREFIX, `${stack} has no BtmTableName output`);
let items: Record<string, AttributeValue>[];
try {
  items = (JSON.parse(awsQuiet(['dynamodb', 'scan', '--profile', 'btm', '--table-name', table, '--output', 'json'])) as ScanOutput).Items ?? [];
} catch {
  fail(PREFIX, `cannot scan ${table}`);
}
const tableCounts = new Map<string, number>();
for (const item of items) {
  if (item['pk']?.S === 'PLAYGROUND') continue;
  const strings: string[] = [];
  for (const value of Object.values(item)) stringsOf(value, strings);
  for (const needle of NEEDLES) {
    if (strings.some((text) => text.includes(needle))) tableCounts.set(needle, (tableCounts.get(needle) ?? 0) + 1);
  }
}
for (const [needle, count] of tableCounts) hits.push({ where: table, needle, count });

// 6. the positive control: ControlFn's own lines, unmasked, not counted
for (const group of controlGroups) {
  const n = messagesOf(group, startTime).filter((message) => message.includes(CONTROL_ADDRESS)).length;
  console.log(`Control: ${n} lines in ${group} (positive control, not counted)`);
}

// 7. counts only, never the matching text
for (const { where, needle, count } of hits) console.log(`hit: ${where} ${needle} ${count}`);
const total = hits.reduce((sum, hit) => sum + hit.count, 0);
console.log(`Canary: ${total} hits`);
if (total > 0) process.exitCode = 1;
