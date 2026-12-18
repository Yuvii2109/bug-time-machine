import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { getAtPath, refake } from '@btm/replay';
import { fingerprint, NAMES_PER_FLIP } from '@btm/shared';
import { buildVariants, EMAIL_SHAPE_FLIPS } from '../src/index.ts';
import type { ShapeFlip, Variant } from '../src/index.ts';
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
  assert.equal(buildVariants(C, F).length, 121);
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
    'shorter-local',
    'other-domain',
    'plus-tag',
    'digits',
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

test('with no fingerprint at the field, the as-reported label is exactly As reported', () => {
  const labels = buildVariants({ ...C, fingerprints: {} }, F)
    .filter((variant) => variant.flip === 'as-reported')
    .map((variant) => variant.label);
  assert.deepEqual(labels, Array<string>(NAMES_PER_FLIP).fill('As reported'));
});

test('with an empty value at the field (no detail after the kind), the as-reported label is As reported', () => {
  const labels = buildVariants({ ...C, fingerprints: { [F]: fingerprint('', 'email') } }, F)
    .filter((variant) => variant.flip === 'as-reported')
    .map((variant) => variant.label);
  assert.deepEqual(labels, Array<string>(NAMES_PER_FLIP).fill('As reported'));
});

test('with no field, only the as-reported variants, labelled As reported, with no properties', () => {
  const variants = buildVariants(C, '');
  assert.equal(variants.length, NAMES_PER_FLIP);
  for (const variant of variants) {
    assert.equal(variant.flip, 'as-reported');
    assert.equal(variant.label, 'As reported');
    assert.deepEqual(variant.properties, []);
  }
});

test('a shape variant also writes the flipped value into the stand-in copy at the field', () => {
  const shapes: Variant[] = buildVariants(C, F).filter((variant) => variant.group === 'shape' && variant.applicable);
  assert.equal(shapes.length, 6 * NAMES_PER_FLIP);
  for (const variant of shapes) {
    const copies = variant.capsule.standIns.flatMap((standIn) => standIn.copies).filter((copy) => copy.path === F);
    assert.equal(copies.length, 1);
    assert.equal(copies[0]?.value, getAtPath(variant.capsule, F), `${variant.flip} name ${variant.name}`);
  }
});

test('the shape flips are exported with their ShapeFlip type', () => {
  const first: ShapeFlip | undefined = EMAIL_SHAPE_FLIPS[0];
  assert.equal(first?.id, 'lower');
});

test('BV7', () => {
  const labels = buildVariants(C, F)
    .filter((variant) => variant.flip === 'shorter-local')
    .map((variant) => variant.label);
  assert.deepEqual(labels, [
    ...Array<string>(NAMES_PER_FLIP).fill('Shorter local part, recorded casing'),
    ...Array<string>(NAMES_PER_FLIP).fill('Shorter local part, lowercase'),
  ]);
});

test('BV8', () => {
  const variant = buildVariants(C, F).find(
    (candidate) => candidate.flip === 'other-domain' && candidate.casing === 'lower' && candidate.name === 1,
  );
  assert.notEqual(variant, undefined);
  if (variant === undefined) return;
  const value = getAtPath(variant.capsule, F);
  assert.equal(typeof value, 'string');
  if (typeof value !== 'string') return;
  assert.equal(value, value.toLowerCase());
  assert.equal(value.endsWith('@mail.test'), true);
  assert.equal(getAtPath(variant.capsule, 'probes[0].key.pk'), `ACCT#${value}`);
});

test('BV9', () => {
  const variant = buildVariants(C, F).find(
    (candidate) => candidate.flip === 'plus-tag' && candidate.casing === 'recorded' && candidate.name === 1,
  );
  assert.notEqual(variant, undefined);
  if (variant === undefined) return;
  assert.deepEqual(variant.properties, ['capital', 'plus-tag']);
});
