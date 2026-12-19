import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import type { Capsule } from '@btm/shared';
import { analyze, honestCard } from '../src/index.ts';
import { disposableTarget, disposableTestCapsule } from './fixtures/disposable-handler.ts';
import { heroTarget, heroTestCapsule } from './fixtures/hero-handler.ts';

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

test('HC1', async () => {
  const D: Capsule = disposableTestCapsule();
  const C = heroTestCapsule();
  const options = { analyzerSha: C.gitSha, nowIso: () => '2026-12-17T14:31:05.000Z', budgetMs: 60_000 };
  const report = await analyze(D, disposableTarget, options);
  assert.equal(report.verdict, 'needs-real-value');
  assert.equal(report.control.sameFailure, 0);
  assert.notEqual(report.rows.length, 0);
  for (const row of report.rows) {
    assert.equal(row.failed, 0);
  }
});

test('HC2', async () => {
  const D: Capsule = disposableTestCapsule();
  const C = heroTestCapsule();
  const options = { analyzerSha: C.gitSha, nowIso: () => '2026-12-17T14:31:05.000Z', budgetMs: 60_000 };
  const report = await analyze(D, disposableTarget, options);
  assert.deepEqual(report.honest, {
    title: 'Not reproduced with stand-ins (0/8). No flip changes anything.',
    lines: [
      'A value-based rule is likely. Checking it needs the real email domain, which we never stored.',
      'Kept: length, capitals, dots, script. Not kept: the actual domain.',
    ],
    facts: [
      { label: 'public webmail', value: 'no' },
      { label: 'reserved/test domain', value: 'no' },
      { label: 'matched a value list the app registered', value: 'yes' },
    ],
    kept: ['length', 'capitals', 'dots', 'script'],
    notKept: ['the actual domain'],
    nextStep: 'Next step: check value-based rules on this path (blocklists, allowlists).',
  });
});

test('HC3', async () => {
  const D: Capsule = disposableTestCapsule();
  const C = heroTestCapsule();
  const options = { analyzerSha: C.gitSha, nowIso: () => '2026-12-17T14:31:05.000Z', budgetMs: 60_000 };
  const rows = (await analyze(D, disposableTarget, options)).rows;
  const card = honestCard({ ...D, sceneFacts: {} }, 'request.body.email', rows, 8);
  assert.deepEqual(card.facts, []);
  assert.equal(
    card.lines[0],
    'A value-based rule is likely. Checking it needs the real email, which we never stored.',
  );
});

test('HC4', async () => {
  const D: Capsule = disposableTestCapsule();
  const C = heroTestCapsule();
  const options = { analyzerSha: C.gitSha, nowIso: () => '2026-12-17T14:31:05.000Z', budgetMs: 60_000 };
  const rows = (await analyze(D, disposableTarget, options)).rows;
  const r = rows[0];
  assert.ok(r !== undefined);
  assert.equal(
    honestCard(D, 'request.body.email', [{ ...r, failed: 3, passed: 5 }], 8).title,
    'Not reproduced with stand-ins (0/8).',
  );
});

test('HC5', async () => {
  const C = heroTestCapsule();
  const options = { analyzerSha: C.gitSha, nowIso: () => '2026-12-17T14:31:05.000Z', budgetMs: 60_000 };
  assert.equal((await analyze(heroTestCapsule(), heroTarget, options)).honest, null);
});
