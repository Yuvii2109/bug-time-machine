import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { getAtPath, refake } from '@btm/replay';
import { buildVariants } from '../src/index.ts';
import { heroTestCapsule } from './fixtures/hero-handler.ts';

const C = heroTestCapsule();
const F = 'request.body.email';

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

test('BV1', () => {
  assert.equal(buildVariants(C, F).length, 57);
});

test('BV2', () => {
  const flips = [...new Set(buildVariants(C, F).map((variant) => variant.flip))];
  assert.deepEqual(flips, [
    'as-reported',
    'lower',
    'upper',
    'first-capital-only',
    'domain-capitals-only',
    'lower-trailing-space',
    'lower-leading-space',
    'to-nfd',
  ]);
});

test('BV3', () => {
  const variant = buildVariants(C, F).find((candidate) => candidate.flip === 'to-nfd');
  assert.notEqual(variant, undefined);
  if (variant === undefined) return;
  assert.equal(variant.applicable, false);
  assert.equal(variant.name, 0);
  assert.deepEqual(variant.properties, []);
});

test('BV4', () => {
  const labels = buildVariants(C, F)
    .filter((variant) => variant.flip === 'as-reported')
    .map((variant) => variant.label);
  assert.deepEqual(labels, Array.from({ length: 8 }, () => 'As reported (3 capitals)'));
});

test('BV5', () => {
  const variant = buildVariants(C, F).find((candidate) => candidate.flip === 'lower' && candidate.name === 1);
  assert.notEqual(variant, undefined);
  if (variant === undefined) return;
  const refaked = refake(C, 1);
  const refakedInput = getAtPath(refaked, F);
  assert.equal(typeof refakedInput, 'string');
  if (typeof refakedInput !== 'string') return;
  assert.equal(getAtPath(variant.capsule, F), refakedInput.toLowerCase());
  assert.equal(
    getAtPath(variant.capsule, 'dbTape[0].input.Key.pk'),
    getAtPath(refaked, 'dbTape[0].input.Key.pk'),
  );
});

test('BV6', () => {
  const names = buildVariants(C, F)
    .filter((variant) => variant.flip === 'upper')
    .map((variant) => variant.name);
  assert.deepEqual(names, [1, 2, 3, 4, 5, 6, 7, 8]);
});
