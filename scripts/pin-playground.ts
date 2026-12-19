import { randomBytes } from 'node:crypto';
import { unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { accountGuard, fail, loadEnvLocal, run, stackFrom, stackOutputs } from './guard.ts';

const PREFIX = 'pin';
const PIN_EXPIRES_AT = 1814313600;
const TRACE_ID_RE = /^[0-9a-f]{32}$/;
const ZERO_TRACE_ID = '00000000000000000000000000000000';

interface CardCopy {
  title: string;
  tryIt: string;
}

const CARDS: Readonly<Record<number, CardCopy>> = {
  1: {
    title: "#1 Capital letters in the email: 'No account'",
    tryIt: 'Sign up as test.user@example.com, then sign in as Test.User@Example.com.',
  },
  2: {
    title: "#2 '1,00,000' saved as ₹1",
    tryIt: 'Sign in, pay corpus 1,00,000, then tap Report a problem.',
  },
  3: {
    title: "#3 A pass for tomorrow gets today's date after midnight",
    tryIt: 'Open the pinned ticket: it was captured at 00:40 IST.',
  },
  4: {
    title: '#4 Imported residents crash Home',
    tryIt: "Tap 'Sign in as an imported resident (demo)'.",
  },
  5: {
    title: '#5 A Hindi guest name crashes the QR pass',
    tryIt: 'Pre-approve a guest named राहुल शर्मा, then tap Show QR. Try José Mañas too.',
  },
  6: {
    title: '#6 A company domain rejected as disposable',
    tryIt: 'Sign up with someone@mailinator.com.',
  },
};

type DynamoAttr = Record<string, unknown>;

type DynamoItem = Record<string, DynamoAttr>;

function plainArgs(argv: readonly string[]): string[] {
  const out: string[] = [];
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === undefined) continue;
    if (arg === '--stack') {
      i += 1;
      continue;
    }
    if (arg.startsWith('--')) continue;
    out.push(arg);
  }
  return out;
}

// ASCII-only JSON (every non-ASCII UTF-16 unit as \uXXXX): the AWS CLI reads file:// in the
// system code page (CP1252 on Windows), which cannot hold ↔, ₹ or Devanagari.
function asciiJson(value: unknown): string {
  return JSON.stringify(value).replace(/[\u0080-\uffff]/g, (ch) => `\\u${ch.charCodeAt(0).toString(16).padStart(4, '0')}`);
}

function withJsonFile<T>(value: unknown, fn: (fileArg: string) => T): T {
  const path = join(tmpdir(), `btm-pin-${randomBytes(8).toString('hex')}.json`);
  writeFileSync(path, asciiJson(value), { encoding: 'utf8' });
  try {
    return fn(`file://${path}`);
  } finally {
    try {
      unlinkSync(path);
    } catch {
      // Best-effort cleanup of temp file.
    }
  }
}

function stringAttr(attr: DynamoAttr | undefined): string | undefined {
  if (attr !== undefined && typeof attr === 'object' && 'S' in attr && typeof attr.S === 'string') {
    return attr.S;
  }
  return undefined;
}

function putItem(tableName: string, item: DynamoItem): void {
  withJsonFile(item, (itemFile) => {
    run('aws', ['dynamodb', 'put-item', '--profile', 'btm', '--table-name', tableName, '--item', itemFile], false);
  });
}

function main(): void {
  // The AWS CLI writes piped JSON in the system code page on Windows unless PYTHONUTF8 is 1;
  // the query output holds ↔ and other non-ASCII text, and run() decodes it as UTF-8.
  process.env['PYTHONUTF8'] = '1';
  loadEnvLocal(PREFIX);
  const stack = stackFrom(process.argv, PREFIX);
  const args = plainArgs(process.argv.slice(2));
  const bugRaw = args[0];
  const traceId = args[1];
  const bug = bugRaw !== undefined && /^[1-6]$/.test(bugRaw) ? Number(bugRaw) : NaN;
  const card = CARDS[bug];
  if (
    card === undefined ||
    args.length !== 2 ||
    traceId === undefined ||
    !TRACE_ID_RE.test(traceId) ||
    traceId === ZERO_TRACE_ID
  ) {
    fail(PREFIX, 'usage: npm run pin -- <bug 1..6> <traceId> [--stack <name>]');
  }

  accountGuard(PREFIX);
  const outputs = stackOutputs(stack);
  const tableName = outputs.BtmTableName;
  if (tableName === undefined || tableName === '') {
    fail(PREFIX, `stack ${stack} has no BtmTableName output`);
  }

  const queryRaw = withJsonFile({ ':pk': { S: `TRACE#${traceId}` } }, (valuesFile) =>
    run(
      'aws',
      [
        'dynamodb',
        'query',
        '--profile',
        'btm',
        '--table-name',
        tableName,
        '--key-condition-expression',
        'pk = :pk',
        '--expression-attribute-values',
        valuesFile,
        '--consistent-read',
        '--output',
        'json',
      ],
      false,
    ),
  );

  const queryRes = JSON.parse(queryRaw) as { Items?: DynamoItem[] };
  const items = queryRes.Items ?? [];
  const hasCap = items.some((item) => stringAttr(item.type) === 'CAP');
  if (!hasCap) {
    fail(PREFIX, 'no capsule for this trace; nothing pinned');
  }

  for (const rawItem of items) {
    const item: DynamoItem = { ...rawItem };
    item.expiresAt = { N: String(PIN_EXPIRES_AT) };

    const isCap = stringAttr(item.type) === 'CAP';
    const isPending = isCap && stringAttr(item.status) === 'pending';
    if (isPending) {
      delete item.hiddenAfter;
      item.status = { S: 'reported' };
    }

    const jsonStr = stringAttr(item.json);
    if (jsonStr !== undefined) {
      let jsonChanged = false;
      const parsed = JSON.parse(jsonStr) as Record<string, unknown>;
      if (Object.hasOwn(parsed, 'expiresAt')) {
        parsed.expiresAt = PIN_EXPIRES_AT;
        jsonChanged = true;
      }
      if (isPending) {
        parsed.status = 'reported';
        parsed.hiddenAfter = null;
        jsonChanged = true;
      }
      if (jsonChanged) {
        const nextJson = JSON.stringify(parsed);
        item.json = { S: nextJson };
        item.bytes = { N: String(new TextEncoder().encode(nextJson).length) };
      }
    }

    putItem(tableName, item);
  }

  putItem(tableName, {
    pk: { S: 'PLAYGROUND' },
    sk: { S: `BUG#${String(bug)}` },
    type: { S: 'CARD' },
    bug: { N: String(bug) },
    title: { S: card.title },
    ticketId: { S: traceId },
    tryIt: { S: card.tryIt },
    expiresAt: { N: String(PIN_EXPIRES_AT) },
  });

  putItem(tableName, {
    pk: { S: `TRACE#${traceId}` },
    sk: { S: 'PIN' },
    type: { S: 'PIN' },
    bug: { N: String(bug) },
    expiresAt: { N: String(PIN_EXPIRES_AT) },
  });

  console.log(`Pinned bug ${String(bug)}`);
}

main();
