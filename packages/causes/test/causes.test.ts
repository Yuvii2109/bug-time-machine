import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { jsonResult } from '@btm/shared';
import type { CauseReport, ReplayTarget } from '@btm/shared';
import { analyze, pickField } from '../src/index.ts';
import { HERO_OPTIONS, heroTarget, heroTestCapsule } from './fixtures/hero-handler.ts';

let previousReplayAllowed: string | undefined;

function readH(): CauseReport {
  return JSON.parse(
    readFileSync(import.meta.dirname + '/../../../fixtures/reports/hero.sample.json', 'utf8'),
  ) as CauseReport;
}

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
  assert.equal(report.rows.length, 16);
  assert.equal(report.totalReplays, 123);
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

test('CE0', () => {
  assert.equal(heroTestCapsule().signature, 'NO_SUCH_ID @ signIn, packages/causes/test/fixtures/hero-handler.ts:14');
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

test('CE2', async () => {
  const capsule = heroTestCapsule();
  const report = await analyze(capsule, heroTarget, {
    analyzerSha: capsule.gitSha,
    nowIso: () => '2026-12-17T14:31:05.000Z',
    budgetMs: 60_000,
  });
  const H = readH();
  assert.deepEqual(
    report.rows.map((row) => ({
      flip: row.flip,
      casing: row.casing,
      failed: row.failed,
      runs: row.runs,
      note: row.note,
    })),
    H.rows.map((row) => ({
      flip: row.flip,
      casing: row.casing,
      failed: row.failed,
      runs: row.runs,
      note: row.note,
    })),
  );
});

test('CE3', async () => {
  const capsule = heroTestCapsule();
  const report = await analyze(capsule, heroTarget, {
    analyzerSha: capsule.gitSha,
    nowIso: () => '2026-12-17T14:31:05.000Z',
    budgetMs: 60_000,
  });
  assert.deepEqual(report.rules, readH().rules);
});

test('CE4', async () => {
  const capsule = heroTestCapsule();
  const report = await analyze(capsule, heroTarget, {
    analyzerSha: capsule.gitSha,
    nowIso: () => '2026-12-17T14:31:05.000Z',
    budgetMs: 60_000,
  });
  assert.deepEqual(report.headline, readH().headline);
});

test('CE5', async () => {
  const capsule = heroTestCapsule();
  const report = await analyze(capsule, heroTarget, {
    analyzerSha: capsule.gitSha,
    nowIso: () => '2026-12-17T14:31:05.000Z',
    budgetMs: 60_000,
  });
  assert.equal(report.linkDiff, 'sign-up stored the email in lowercase; sign-in looked it up with 3 capitals.');
});

test('CE6', async () => {
  const capsule = heroTestCapsule();
  const report = await analyze(capsule, heroTarget, {
    analyzerSha: capsule.gitSha,
    nowIso: () => '2026-12-17T14:31:05.000Z',
    budgetMs: 60_000,
  });
  assert.equal(report.probeLine, 'At crash time we checked 2 spellings: as typed (not found), lowercase (found).');
});

test('CE7', async () => {
  const capsule = heroTestCapsule();
  const report = await analyze(capsule, heroTarget, {
    analyzerSha: capsule.gitSha,
    nowIso: () => '2026-12-17T14:31:05.000Z',
    budgetMs: 60_000,
  });
  assert.deepEqual(report.notTested, readH().notTested);
});

test('CE8', async () => {
  const capsule = heroTestCapsule();
  const report = await analyze(capsule, heroTarget, {
    analyzerSha: capsule.gitSha,
    nowIso: () => '2026-12-17T14:31:05.000Z',
    budgetMs: 60_000,
  });
  assert.equal(report.totalReplays, 123);
});

test('when the time budget trips, each row that never ran is listed once in notTested', async () => {
  const report = await analyze(heroTestCapsule(), heroTarget, {
    analyzerSha: 'test',
    nowIso: () => '2026-12-17T14:31:00.000Z',
    budgetMs: 0,
  });
  assert.equal(report.verdict, 'reproduced');
  assert.equal(report.totalReplays, 3);
  const lines = report.notTested.filter((line) => line.endsWith(': not run (time budget)'));
  assert.equal(new Set(lines).size, lines.length);
  // Only the first 7 are pinned: later cards (A-T08 identity rows) append rows after the shape rows.
  assert.deepEqual(
    lines.slice(0, 7),
    [
      'As reported (3 capitals): not run (time budget)',
      'All lowercase: not run (time budget)',
      'ALL UPPERCASE: not run (time budget)',
      'Capital on first letter only: not run (time budget)',
      'Capital in domain only: not run (time budget)',
      'Lowercase + trailing space: not run (time budget)',
      'Lowercase + leading space: not run (time budget)',
    ],
  );
});
