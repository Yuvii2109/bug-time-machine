import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRing } from '../src/ring.ts';

test('RG1', () => {
  const ring = createRing<number>(3);
  for (const n of [1, 2, 3, 4, 5]) ring.push(n);
  assert.deepEqual(ring.all(), [3, 4, 5]);
});

test('RG2', () => {
  const ring = createRing<number>(3);
  ring.push(1);
  const a = ring.all();
  a.push(9);
  assert.deepEqual(ring.all(), [1]);
});

test('RG3', () => {
  const ring = createRing<number>(50);
  for (let n = 0; n <= 49; n += 1) ring.push(n);
  const all = ring.all();
  assert.equal(all.length, 50);
  assert.equal(all[0], 0);
  assert.equal(all[49], 49);
});

test('RG4', () => {
  assert.deepEqual(createRing(5).all(), []);
});
