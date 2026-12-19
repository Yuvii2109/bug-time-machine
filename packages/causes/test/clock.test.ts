import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import type { Capsule, ClockFinding, ReplayTarget } from '@btm/shared';
import { analyze, clockFinding } from '../src/index.ts';
import { nightTestCapsule, preapproveTarget } from './fixtures/preapprove-handler.ts';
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

test('CS1', async () => {
  const N: Capsule = nightTestCapsule();
  const T: ReplayTarget = preapproveTarget;
  const finding: ClockFinding = await clockFinding(T, N, 'Asia/Kolkata');
  assert.deepEqual(finding.hours.map((h) => h.at), [
    '00:00', '01:00', '02:00', '03:00', '04:00', '05:00',
    '06:00', '07:00', '08:00', '09:00', '10:00', '11:00',
    '12:00', '13:00', '14:00', '15:00', '16:00', '17:00',
    '18:00', '19:00', '20:00', '21:00', '22:00', '23:00',
  ]);
});

test('CS2', async () => {
  const N: Capsule = nightTestCapsule();
  const T: ReplayTarget = preapproveTarget;
  const finding: ClockFinding = await clockFinding(T, N, 'Asia/Kolkata');
  assert.deepEqual(finding.hours.map((h) => h.outcome), [
    'same-failure', 'same-failure', 'same-failure', 'same-failure', 'same-failure', 'same-failure',
    'pass', 'pass', 'pass', 'pass', 'pass', 'pass',
    'pass', 'pass', 'pass', 'pass', 'pass', 'pass',
    'pass', 'pass', 'pass', 'pass', 'pass', 'pass',
  ]);
});

test('CS3', async () => {
  const N: Capsule = nightTestCapsule();
  const T: ReplayTarget = preapproveTarget;
  const finding: ClockFinding = await clockFinding(T, N, 'Asia/Kolkata');
  assert.deepEqual(finding.boundaries, [
    { failsAt: '05:29', passesAt: '05:30', note: '05:30 IST = 00:00 UTC' },
    { failsAt: '00:00', passesAt: '23:59', note: '00:00 IST = 18:30 UTC' },
  ]);
});

test('CS4', async () => {
  const N: Capsule = nightTestCapsule();
  const T: ReplayTarget = preapproveTarget;
  const options = { analyzerSha: N.gitSha, nowIso: () => '2026-12-18T00:00:00.000Z', budgetMs: 60_000 };
  const report = await analyze(N, T, { ...options, zone: 'Asia/Kolkata' });
  assert.equal(report.verdict, 'reproduced');
  assert.deepEqual(report.rows.map((r) => [r.flip, r.param, r.failed, r.runs]), [
    ['as-reported', null, 8, 8],
    ['tz', ':UTC', 1, 1],
    ['tz', 'Asia/Kolkata', 1, 1],
  ]);
  assert.equal(report.totalReplays, 49);
});

test('CS5', async () => {
  const N: Capsule = nightTestCapsule();
  const T: ReplayTarget = preapproveTarget;
  const options = { analyzerSha: N.gitSha, nowIso: () => '2026-12-18T00:00:00.000Z', budgetMs: 60_000 };
  const report = await analyze(N, T, { ...options, zone: 'Asia/Kolkata' });
  assert.deepEqual(report.headline, [
    'Hourly sweep in IST: wrong at 00:00–05:00, right at 06:00–23:00.',
    'Fails at 05:29 and passes at 05:30 IST (05:30 IST = 00:00 UTC).',
    'Fails at 00:00 and passes at 23:59 IST (00:00 IST = 18:30 UTC).',
    'Server time zone made no difference.',
    'The date changes at 00:00 UTC instead of midnight IST.',
  ]);
});

test('CS6', async () => {
  const N: Capsule = nightTestCapsule();
  const options = { analyzerSha: N.gitSha, nowIso: () => '2026-12-18T00:00:00.000Z', budgetMs: 60_000 };
  assert.equal((await analyze(heroTestCapsule(), heroTarget, options)).clock, null);
});
