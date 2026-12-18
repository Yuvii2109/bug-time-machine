/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Capsule, DbOutcome, DbTapeEntry, StandIn } from '@btm/shared';
import {
  capturedAtText,
  fingerprintLines,
  keyText,
  otherCapsulesNote,
  probeText,
  replayCommands,
  requestLine,
  roleWord,
  sha7,
  standInRows,
  standInSummary,
  tapeLine,
  whereItFailed,
} from '../src/ticket/view.ts';

const HERO = '4bf92f3577b34da6a3ce929d0e0e4736';

function tape(i: number, op: string, input: DbTapeEntry['input'], outcome: DbOutcome): DbTapeEntry {
  return { i, op, table: 'AppTable', input, outcome };
}

const CF4 = 'email · 24 chars · 3 capitals (at word starts) · no edge spaces · Latin script · shape Xx+.Xx+@Xx+.x+';
const SECRET: StandIn = {
  id: 'v2',
  kind: 'secret',
  canonical: '[DROPPED]',
  kept: [],
  notKept: ['everything (dropped)'],
  copies: [{ path: 'request.body.otp', role: 'input', value: '[DROPPED]', shape: null }],
};

function loadSampleCapsule(): Capsule {
  return JSON.parse(
    readFileSync(fileURLToPath(new URL('../../../fixtures/capsules/hero.sample.json', import.meta.url)), 'utf8'),
  ) as Capsule;
}

test('VW1', () => {
  const S = loadSampleCapsule();
  assert.equal(sha7(S.gitSha), '3f9c2e1');
});

test('VW2', () => {
  assert.equal(sha7('unknown'), 'unknown');
});

test('VW3', () => {
  assert.equal(sha7('3F9C2E1A7B4D5E6F8091A2B3C4D5E6F708192A3B'), 'unknown');
});

test('VW4', () => {
  const S = loadSampleCapsule();
  assert.equal(whereItFailed(S), 'signIn, apps/darwaza-api/src/auth/signin.ts:14');
});

test('VW5', () => {
  const S = loadSampleCapsule();
  assert.equal(whereItFailed({ ...S, site: null }), 'unknown');
});

test('VW6', () => {
  const S = loadSampleCapsule();
  assert.equal(requestLine(S), 'POST /api/app/signin → 404 NO_SUCH_ID');
});

test('VW7', () => {
  const S = loadSampleCapsule();
  assert.equal(requestLine({ ...S, response: { statusCode: 500, code: null } }), 'POST /api/app/signin → 500');
});

test('VW8', () => {
  const S = loadSampleCapsule();
  assert.deepEqual(fingerprintLines(S), [{ path: 'request.body.email', text: CF4 }]);
});

test('VW9', () => {
  const S = loadSampleCapsule();
  assert.deepEqual(fingerprintLines({ ...S, fingerprints: {} }), []);
});

test('VW10', () => {
  assert.deepEqual((['input', 'lookup', 'stored'] as const).map(roleWord), ['Typed', 'Looked up', 'Stored']);
});

test('VW11', () => {
  const S = loadSampleCapsule();
  assert.deepEqual(standInRows(S), [
    { where: 'request.body.email', role: 'Typed', value: 'Ashok.Bhadra@Example.com' },
    { where: 'dbTape[0].input.Key.pk', role: 'Looked up', value: 'ACCT#Ashok.Bhadra@Example.com' },
    { where: 'probes[0].key.pk', role: 'Looked up', value: 'ACCT#ashok.bhadra@example.com' },
    { where: 'probes[0].item.pk', role: 'Stored', value: 'ACCT#ashok.bhadra@example.com' },
  ]);
});

test('VW12', () => {
  const S = loadSampleCapsule();
  assert.deepEqual(standInSummary(S), [
    'We swapped your email for a fake one with the same shape.',
    'Fake value: Ashok.Bhadra@Example.com',
    "Kept: total length, each part's length, capitals pattern, dots, plus-tag, digit count, script, name↔email link.",
    'Not kept: actual letters, real provider.',
  ]);
});

test('VW13', () => {
  const S = loadSampleCapsule();
  assert.deepEqual(standInSummary({ ...S, standIns: [SECRET] }), [
    'We dropped a secret value. It was never stored.',
  ]);
});

test('VW14', () => {
  const S = loadSampleCapsule();
  assert.deepEqual(standInSummary({ ...S, standIns: [] }), []);
});

test('VT1', () => {
  assert.equal(
    keyText({ pk: 'ACCT#Ashok.Bhadra@Example.com', sk: 'ACCOUNT' }),
    'pk=ACCT#Ashok.Bhadra@Example.com, sk=ACCOUNT',
  );
});

test('VT2', () => {
  assert.equal(
    keyText({ pk: 'DUES#u_7c1e4a9b2d5f8036', n: 3, ok: true, tags: ['a'], x: null }),
    'pk=DUES#u_7c1e4a9b2d5f8036, n=3, ok=true, tags=["a"], x=null',
  );
});

test('VT3', () => {
  const S = loadSampleCapsule();
  const entry = S.dbTape[0];
  assert.ok(entry !== undefined);
  assert.equal(tapeLine(entry), '0. GetItem AppTable pk=ACCT#Ashok.Bhadra@Example.com, sk=ACCOUNT → not found');
});

test('VT4', () => {
  assert.equal(
    tapeLine(
      tape(
        1,
        'GetItem',
        { Key: { pk: 'ACCT#ashok.bhadra@example.com', sk: 'ACCOUNT' } },
        { kind: 'found', item: { pk: 'ACCT#ashok.bhadra@example.com', sk: 'ACCOUNT', userId: 'u_7c1e4a9b2d5f8036' } },
      ),
    ),
    '1. GetItem AppTable pk=ACCT#ashok.bhadra@example.com, sk=ACCOUNT → found',
  );
});

test('VT5', () => {
  assert.equal(
    tapeLine(
      tape(
        2,
        'PutItem',
        {
          Item: { pk: 'PAY#pay_0123456789abcdef', sk: 'PAY', amountPaise: 1234500 },
          ConditionExpression: 'attribute_not_exists(pk)',
        },
        { kind: 'written' },
      ),
    ),
    '2. PutItem AppTable pk=PAY#pay_0123456789abcdef, sk=PAY → written',
  );
});

test('VT6', () => {
  assert.equal(
    tapeLine(
      tape(
        3,
        'Query',
        { KeyConditionExpression: 'pk = :pk', ExpressionAttributeValues: { ':pk': 'USER#u_7c1e4a9b2d5f8036' } },
        { kind: 'items', items: [{ pk: 'a' }, { pk: 'b' }] },
      ),
    ),
    '3. Query AppTable :pk=USER#u_7c1e4a9b2d5f8036 → 2 items',
  );
});

test('VT7', () => {
  assert.equal(
    tapeLine(
      tape(
        3,
        'Query',
        { KeyConditionExpression: 'pk = :pk', ExpressionAttributeValues: { ':pk': 'USER#u_7c1e4a9b2d5f8036' } },
        { kind: 'items', items: [{ pk: 'a' }] },
      ),
    ),
    '3. Query AppTable :pk=USER#u_7c1e4a9b2d5f8036 → 1 item',
  );
  assert.equal(
    tapeLine(
      tape(
        3,
        'Query',
        { KeyConditionExpression: 'pk = :pk', ExpressionAttributeValues: { ':pk': 'USER#u_7c1e4a9b2d5f8036' } },
        { kind: 'items', items: [] },
      ),
    ),
    '3. Query AppTable :pk=USER#u_7c1e4a9b2d5f8036 → 0 items',
  );
});

test('VT8', () => {
  assert.equal(
    tapeLine(
      tape(
        4,
        'UpdateItem',
        { Key: { pk: 'USER#u_7c1e4a9b2d5f8036', sk: 'PROFILE' } },
        { kind: 'error', name: 'ConditionalCheckFailedException' },
      ),
    ),
    '4. UpdateItem AppTable pk=USER#u_7c1e4a9b2d5f8036, sk=PROFILE → error ConditionalCheckFailedException',
  );
});

test('VT9', () => {
  assert.equal(tapeLine(tape(5, 'Scan', {}, { kind: 'items', items: [] })), '5. Scan AppTable → 0 items');
});

test('VT10', () => {
  const S = loadSampleCapsule();
  const probe = S.probes[0];
  assert.ok(probe !== undefined);
  assert.equal(probeText(probe), 'lowercase: pk=ACCT#ashok.bhadra@example.com, sk=ACCOUNT → found');
});

test('VT11', () => {
  const S = loadSampleCapsule();
  const probe = S.probes[0];
  assert.ok(probe !== undefined);
  assert.equal(
    probeText({ ...probe, operator: 'trim', found: false }),
    'trimmed: pk=ACCT#ashok.bhadra@example.com, sk=ACCOUNT → not found',
  );
  assert.equal(
    probeText({ ...probe, operator: 'nfc', found: false }),
    'NFC: pk=ACCT#ashok.bhadra@example.com, sk=ACCOUNT → not found',
  );
  assert.equal(
    probeText({ ...probe, operator: 'canonical', found: false }),
    'lowercase and trimmed: pk=ACCT#ashok.bhadra@example.com, sk=ACCOUNT → not found',
  );
});

test('VT12', () => {
  assert.deepEqual(replayCommands(HERO), [
    'npm run btm -- pull 4bf92f3577b34da6a3ce929d0e0e4736',
    'npm run btm -- replay 4bf92f3577b34da6a3ce929d0e0e4736',
  ]);
});

test('VT13', () => {
  assert.deepEqual([0, 1, 2].map(otherCapsulesNote), [
    null,
    'This trace has 1 other capture. The newest one is shown.',
    'This trace has 2 other captures. The newest one is shown.',
  ]);
});

test('VT14', () => {
  assert.equal(capturedAtText('2026-12-17T14:30:00.000Z'), 'Captured 2026-12-17 14:30:00 UTC');
  assert.equal(capturedAtText('2026-12-17T14:30:00Z'), 'Captured 2026-12-17 14:30:00 UTC');
  assert.equal(capturedAtText('yesterday'), 'Captured yesterday');
});
