import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NBSP_CHARS, ZERO_WIDTH_CHARS } from '../src/constants.ts';

const codePoints = (chars: readonly string[]): number[] => chars.map((c) => c.codePointAt(0) ?? -1);

test('CN1 NBSP_CHARS code points, in order', () => {
  assert.deepEqual(codePoints(NBSP_CHARS), [160, 8199, 8239]);
});

test('CN2 ZERO_WIDTH_CHARS code points, in order', () => {
  assert.deepEqual(codePoints(ZERO_WIDTH_CHARS), [8203, 8204, 8205, 8288, 65279]);
});
