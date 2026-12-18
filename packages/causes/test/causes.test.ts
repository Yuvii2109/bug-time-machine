import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { jsonResult } from '@btm/shared';
import type { ReplayTarget } from '@btm/shared';
import { analyze, pickField } from '../src/index.ts';
import { HERO_OPTIONS, heroTarget, heroTestCapsule } from './fixtures/hero-handler.ts';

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

test('AN1', () => {
  assert.equal(pickField(heroTestCapsule()), 'request.body.email');
});

test('AN2', () => {
  const capsule = heroTestCapsule();
  assert.equal(pickField({ ...capsule, standIns: [] }), '');
});

test('AN3', async () => {
  const capsule = heroTestCapsule();
  const options = {
    analyzerSha: capsule.gitSha,
    nowIso: () => '2026-12-17T14:31:05.000Z',
    budgetMs: 60_000,
  };
  const report = await analyze(capsule, heroTarget, options);
  assert.equal(report.rows.length, 8);
  assert.equal(report.totalReplays, 59);
  assert.equal(report.createdAt, '2026-12-17T14:31:05.000Z');
  assert.deepEqual(report.rows[7], {
    flip: 'to-nfd',
    group: 'shape',
    label: 'Decomposed accents (NFD)',
    casing: null,
    param: null,
    runs: 0,
    failed: 0,
    passed: 0,
    differentFailure: 0,
    inconclusive: 0,
    outcome: 'n/a',
    note: 'no accents in this value',
    properties: [],
  });
});

test('CE1', async () => {
  const capsule = heroTestCapsule();
  const options = {
    analyzerSha: capsule.gitSha,
    nowIso: () => '2026-12-17T14:31:05.000Z',
    budgetMs: 60_000,
  };
  const report = await analyze(capsule, heroTarget, options);
  assert.equal(report.verdict, 'reproduced');
  assert.deepEqual(report.control, {
    runs: 3,
    sameFailure: 3,
    signature: capsule.signature,
  });
});

test('CE9', async () => {
  const capsule = heroTestCapsule();
  const target: ReplayTarget = {
    app: async () => jsonResult(200, { ok: true }),
    btmOptions: HERO_OPTIONS,
  };
  const options = {
    analyzerSha: capsule.gitSha,
    nowIso: () => '2026-12-17T14:31:05.000Z',
    budgetMs: 60_000,
  };
  const report = await analyze({ ...capsule, gitSha: 'a'.repeat(40) }, target, options);
  assert.equal(report.verdict, 'code-changed');
  assert.deepEqual(report.rows, []);
  assert.equal(report.totalReplays, 3);
});

test('CE10', async () => {
  const capsule = heroTestCapsule();
  const target: ReplayTarget = {
    app: async () => jsonResult(200, { ok: true }),
    btmOptions: HERO_OPTIONS,
  };
  const options = {
    analyzerSha: capsule.gitSha,
    nowIso: () => '2026-12-17T14:31:05.000Z',
    budgetMs: 60_000,
  };
  const report = await analyze(capsule, target, options);
  assert.equal(report.verdict, 'needs-real-value');
});
