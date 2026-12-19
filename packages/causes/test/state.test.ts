import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import type { Capsule, CauseReport, Item, ReplayTarget } from '@btm/shared';
import type { Variant } from '../src/index.ts';
import { analyze, buildVariants, statePropertiesOf, stateTarget } from '../src/index.ts';
import { meTarget, meTestCapsule } from './fixtures/me-handler.ts';
import { heroTestCapsule } from './fixtures/hero-handler.ts';

// The fictional seed name of CONTRACTS 6.2 (11 code points), written as escapes.
const N4 = '\u{0938}\u{0941}\u{0928}\u{0940}\u{0924}\u{093e} \u{0926}\u{0947}\u{0935}\u{0940}';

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

function tapeItem(capsule: Capsule): Item {
  const outcome = capsule.dbTape[0]?.outcome;
  if (outcome?.kind !== 'found') throw new Error('dbTape[0] has no found item');
  return outcome.item;
}

function variantOf(variants: readonly Variant[], label: string, name: number): Variant {
  const variant = variants.find((candidate) => candidate.label === label && candidate.name === name);
  if (variant === undefined) throw new Error(`no variant ${label} for name ${name}`);
  return variant;
}

test('SA1', () => {
  const M: Capsule = meTestCapsule();
  assert.deepEqual(stateTarget(M), { i: 0, prefix: 'USER#' });
  assert.equal(stateTarget(heroTestCapsule()), null);
});

test('SA2', () => {
  const M: Capsule = meTestCapsule();
  const I = tapeItem(M);
  assert.deepEqual(statePropertiesOf(I, 'USER#', null), ['missing:vehicles']);
  const withoutName = structuredClone(I);
  delete withoutName.name;
  assert.deepEqual(statePropertiesOf(withoutName, 'USER#', 'name'), ['missing:vehicles', 'missing:name']);
  assert.deepEqual(statePropertiesOf({ ...I, vehicles: [] }, 'USER#', null), []);
});

test('SA3', () => {
  const M: Capsule = meTestCapsule();
  const variants = buildVariants(M, '');
  assert.equal(variants.length, 72);
  assert.deepEqual([...new Set(variants.map((v) => v.label))], [
    'As reported',
    'Add vehicles = []',
    'Add vehicles = [{"type":"car","slot":"B-12"}]',
    'Remove createdAt',
    'Remove flat',
    'Remove importedFrom',
    'Remove name',
    'Remove phone',
    'Remove userId',
  ]);
});

test('SA4', () => {
  const M: Capsule = meTestCapsule();
  const variants = buildVariants(M, '');
  const removed = tapeItem(variantOf(variants, 'Remove name', 1).capsule);
  assert.equal(Object.hasOwn(removed, 'name'), false);
  assert.equal(Object.hasOwn(removed, 'flat'), true);
  assert.equal(tapeItem(M).name, N4);
  const added = tapeItem(variantOf(variants, 'Add vehicles = []', 1).capsule);
  assert.deepEqual(added.vehicles, []);
});

test('SA5', async () => {
  const M: Capsule = meTestCapsule();
  const T: ReplayTarget = meTarget;
  const options = { analyzerSha: M.gitSha, nowIso: () => '2026-12-19T13:30:00.000Z', budgetMs: 60_000 };
  const R: CauseReport = await analyze(M, T, options);
  assert.deepEqual(R.rows.map((r) => [r.flip, r.param, r.failed, r.passed, r.runs, r.note]), [
    ['as-reported', null, 8, 0, 8, ''],
    ['add-attribute', 'vehicles = []', 0, 8, 8, 'fixes it'],
    ['add-attribute', 'vehicles = [{"type":"car","slot":"B-12"}]', 0, 8, 8, 'fixes it'],
    ['remove-attribute', 'createdAt', 8, 0, 8, 'no effect'],
    ['remove-attribute', 'flat', 8, 0, 8, 'no effect'],
    ['remove-attribute', 'importedFrom', 8, 0, 8, 'no effect'],
    ['remove-attribute', 'name', 8, 0, 8, 'no effect'],
    ['remove-attribute', 'phone', 8, 0, 8, 'no effect'],
    ['remove-attribute', 'userId', 8, 0, 8, 'no effect'],
  ]);
});

test('SA6', async () => {
  const M: Capsule = meTestCapsule();
  const T: ReplayTarget = meTarget;
  const options = { analyzerSha: M.gitSha, nowIso: () => '2026-12-19T13:30:00.000Z', budgetMs: 60_000 };
  const R: CauseReport = await analyze(M, T, options);
  assert.equal(R.verdict, 'reproduced');
  assert.equal(R.totalReplays, 75);
  assert.deepEqual(R.rules.filter((r) => r.property.startsWith('missing:')).map((r) => [r.property, r.kind]), [
    ['missing:vehicles', 'primary'],
    ['missing:createdAt', 'no-effect'],
    ['missing:flat', 'no-effect'],
    ['missing:importedFrom', 'no-effect'],
    ['missing:name', 'no-effect'],
    ['missing:phone', 'no-effect'],
    ['missing:userId', 'no-effect'],
  ]);
});

test('SA7', async () => {
  const M: Capsule = meTestCapsule();
  const T: ReplayTarget = meTarget;
  const options = { analyzerSha: M.gitSha, nowIso: () => '2026-12-19T13:30:00.000Z', budgetMs: 60_000 };
  const R: CauseReport = await analyze(M, T, options);
  assert.deepEqual(R.headline, [
    'Every replay with no vehicles attribute on the stored row failed (7 kinds of change × 8 names = 56/56).',
    'Every replay with vehicles on the stored row passed (16/16).',
    'Removing createdAt, removing flat, removing importedFrom, removing name, removing phone and removing userId made no difference.',
    'The cause came from stored data, not the request.',
  ]);
});
