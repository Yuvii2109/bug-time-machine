import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import type { Capsule, CauseReport, ReplayTarget, StandIn } from '@btm/shared';
import { analyze, buildVariants, SCRIPT_FLIPS, scriptPropertiesOf, scriptTarget } from '../src/index.ts';
import { PASS_GUEST_NAME, passTarget, passTestCapsule, storedTextStandIn } from './fixtures/pass-handler.ts';
import { meTestCapsule } from './fixtures/me-handler.ts';
import { heroTestCapsule } from './fixtures/hero-handler.ts';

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

// The SCRIPT_FLIPS entry with this id, applied to V.
function A(id: string): string {
  const V: string = PASS_GUEST_NAME;
  const flip = SCRIPT_FLIPS.find((candidate) => candidate.id === id);
  assert.ok(flip, `no script flip ${id}`);
  return flip.apply(V);
}

async function reportOf(): Promise<CauseReport> {
  const G: Capsule = passTestCapsule();
  const T: ReplayTarget = passTarget;
  return analyze(G, T, { analyzerSha: G.gitSha, nowIso: () => '2026-12-19T15:00:00.000Z', budgetMs: 60_000 });
}

test('SP1', () => {
  assert.deepEqual(SCRIPT_FLIPS.map((f) => [f.id, f.label]), [
    ['script-ascii', 'Same length, ASCII'],
    ['script-latin1', 'Latin-1 accents (\u{e9})'],
    ['script-devanagari', 'Devanagari'],
    ['script-tamil', 'Tamil'],
    ['script-latin-ext-a', 'Latin Extended-A (\u{141})'],
    ['add-rupee-sign', 'With \u{20b9}'],
    ['add-emoji', 'With an emoji'],
    ['half-length', 'Half length'],
    ['double-length', 'Double length'],
  ]);
});

test('SP2', () => {
  assert.equal(A('script-ascii'), 'udecaa cjrc');
  assert.equal(A('script-latin1'), '\u{ec}\u{f6}\u{fa}\u{f5}\u{f4}\u{f3} \u{f6}\u{ff}\u{e9}\u{f5}');
  assert.equal(A('script-latin-ext-a'), '\u{141}decaa cjrc');
  assert.equal(A('add-rupee-sign'), 'udecaa cjrc \u{20b9}');
  assert.equal(A('add-emoji'), 'udecaa cjrc \u{1f642}');
});

test('SP3', () => {
  const V: string = PASS_GUEST_NAME;
  assert.equal(
    A('script-devanagari'),
    '\u{0923}\u{092d}\u{0938}\u{092c}\u{0933}\u{092a} \u{0936}\u{0935}\u{0920}\u{092c}',
  );
  assert.equal(
    A('script-tamil'),
    '\u{0bb1}\u{0b95}\u{0bb8}\u{0bb9}\u{0bb4}\u{0bb7} \u{0bb6}\u{0ba3}\u{0bae}\u{0bb9}',
  );
  assert.equal(A('half-length'), '\u{0938}\u{0941}\u{0928}\u{0940}\u{0924}\u{093e}');
  assert.equal(A('double-length'), V + V);
});

test('SP4', () => {
  assert.deepEqual(scriptPropertiesOf('Jos\u{e9} Ma\u{f1}as'), []);
  assert.deepEqual(scriptPropertiesOf('Jose\u{0301}'), ['above-latin1']);
  assert.deepEqual(scriptPropertiesOf('udecaa cjrc \u{20b9}'), ['above-latin1']);
  assert.deepEqual(scriptPropertiesOf('udecaa cjrc'), []);
});

test('SP5', () => {
  const V: string = PASS_GUEST_NAME;
  const G: Capsule = passTestCapsule();
  assert.equal(scriptTarget(G), 'dbTape[0].outcome.item.guestName');
  assert.equal(scriptTarget(heroTestCapsule()), null);
  const standIn: StandIn = storedTextStandIn('dbTape[0].outcome.item.name', V);
  const M2: Capsule = { ...meTestCapsule(), standIns: [standIn] };
  assert.deepEqual(buildVariants(M2, '').filter((v) => v.group === 'script'), []);
});

test('SP6', async () => {
  const R = await reportOf();
  assert.deepEqual(R.rows.map((r) => [r.flip, r.failed, r.passed, r.runs, r.note]), [
    ['as-reported', 8, 0, 8, ''],
    ['script-ascii', 0, 8, 8, 'fixes it'],
    ['script-latin1', 0, 8, 8, 'fixes it'],
    ['script-devanagari', 8, 0, 8, ''],
    ['script-tamil', 8, 0, 8, ''],
    ['script-latin-ext-a', 8, 0, 8, ''],
    ['add-rupee-sign', 8, 0, 8, ''],
    ['add-emoji', 8, 0, 8, ''],
    ['half-length', 8, 0, 8, 'no effect'],
    ['double-length', 8, 0, 8, 'no effect'],
  ]);
});

test('SP7', async () => {
  const R = await reportOf();
  assert.equal(R.verdict, 'reproduced');
  assert.equal(R.totalReplays, 83);
  assert.deepEqual(R.rules.filter((r) => ['length', 'above-latin1'].includes(r.property)).map((r) => [r.property, r.kind]), [
    ['length', 'no-effect'],
    ['above-latin1', 'primary'],
  ]);
});

test('SP8', async () => {
  const R = await reportOf();
  assert.deepEqual(R.headline, [
    'Every replay with a character above U+00FF failed (8 kinds of change \u{d7} 8 names = 64/64).',
    'Every replay with every character at or below U+00FF passed (16/16).',
    'Length made no difference.',
    'Not English vs non-English. The cut-off is U+00FF.',
  ]);
});
