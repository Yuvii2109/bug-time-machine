import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import type { Capsule, ReplayTarget } from '@btm/shared';
import { analyze, NUMBER_FLIPS, numberPropertiesOf, pickField } from '../src/index.ts';
import { payApp, PAY_OPTIONS, payTestCapsule } from './fixtures/pay-handler.ts';

let previousReplayAllowed: string | undefined;

before(() => {
  previousReplayAllowed = process.env.BTM_REPLAY_ALLOWED;
  process.env.BTM_REPLAY_ALLOWED = 'true';
});

after(() => {
  if (previousReplayAllowed === undefined) {
    delete process.env.BTM_REPLAY_ALLOWED;
  } else {
    process.env.BTM_REPLAY_ALLOWED = previousReplayAllowed;
  }
});

function on(id: string, x: string): string {
  const flip = NUMBER_FLIPS.find((candidate) => candidate.id === id);
  assert.notEqual(flip, undefined);
  if (flip === undefined) throw new Error('missing flip');
  return flip.apply(x);
}

test('NF1', () => {
  assert.equal(on('strip-commas', '1,00,000'), '100000');
});

test('NF2', () => {
  assert.equal(on('western-grouping', '1,00,000'), '100,000');
});

test('NF3', () => {
  assert.equal(on('indian-grouping', '1,00,000'), '1,00,000');
});

test('NF4', () => {
  assert.equal(on('space-separators', '1,00,000'), '100 000');
});

test('NF5', () => {
  assert.equal(on('rupee-prefix', '1,00,000'), '₹1,00,000');
});

test('NF6', () => {
  assert.equal(on('add-decimals', '1,00,000'), '100000.00');
});

test('NF7', () => {
  assert.equal(on('add-decimals', '100.50'), '100.50');
});

test('NF8', () => {
  assert.equal(on('western-grouping', '721794'), '721,794');
  assert.equal(on('indian-grouping', '721794'), '7,21,794');
});

test('NF9', () => {
  assert.deepEqual(numberPropertiesOf('1,00,000'), ['group-separator']);
  assert.deepEqual(numberPropertiesOf('100000.00'), ['decimals']);
});

test('NF10', () => {
  assert.deepEqual(numberPropertiesOf('₹1,00,000'), ['group-separator', 'rupee-prefix']);
});

test('NR1', () => {
  const P: Capsule = payTestCapsule();
  assert.equal(pickField(P), 'request.body.amount');
});

test('NR2', async () => {
  const P: Capsule = payTestCapsule();
  const T: ReplayTarget = { app: payApp, btmOptions: PAY_OPTIONS };
  const options = { analyzerSha: P.gitSha, nowIso: () => '2026-12-17T14:31:05.000Z', budgetMs: 60_000 };
  const report = await analyze(P, T, options);
  assert.deepEqual(
    report.rows.map((r) => [r.flip, r.failed, r.differentFailure, r.passed, r.runs, r.note]),
    [
      ['as-reported', 8, 0, 0, 8, ''],
      ['strip-commas', 0, 0, 8, 8, 'fixes it'],
      ['western-grouping', 8, 0, 0, 8, ''],
      ['space-separators', 8, 0, 0, 8, ''],
      ['rupee-prefix', 0, 8, 0, 8, ''],
      ['add-decimals', 0, 0, 8, 8, 'fixes it'],
    ],
  );
});

test('NR3', async () => {
  const P: Capsule = payTestCapsule();
  const T: ReplayTarget = { app: payApp, btmOptions: PAY_OPTIONS };
  const options = { analyzerSha: P.gitSha, nowIso: () => '2026-12-17T14:31:05.000Z', budgetMs: 60_000 };
  const report = await analyze(P, T, options);
  assert.equal(report.verdict, 'reproduced');
  assert.equal(report.totalReplays, 51);
});

test('NR4', async () => {
  const P: Capsule = payTestCapsule();
  const T: ReplayTarget = { app: payApp, btmOptions: PAY_OPTIONS };
  const options = { analyzerSha: P.gitSha, nowIso: () => '2026-12-17T14:31:05.000Z', budgetMs: 60_000 };
  const report = await analyze(P, T, options);
  assert.deepEqual(report.headline, [
    'Every replay with a group separator in the amount failed (3 kinds of change × 8 names = 24/24).',
    'Every replay with no group separators passed (16/16).',
  ]);
});
