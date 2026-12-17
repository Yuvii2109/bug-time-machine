import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NAME_PARTS, standInDomain } from '../src/index.ts';

test('ND1', () => {
  for (const part of NAME_PARTS) assert.match(part, /^[a-z]{3,8}$/);
});
test('ND2', () => {
  assert.equal(new Set(NAME_PARTS).size, 40);
  assert.equal(NAME_PARTS.length, 40);
});
test('ND3', () => {
  assert.deepEqual([3, 4, 5, 6, 7, 8].map((length) => NAME_PARTS.filter((part) => part.length === length).length), [7, 7, 7, 7, 6, 6]);
});
test('ND4', () => {
  assert.equal(NAME_PARTS.includes('ashok') && NAME_PARTS.includes('bhadra'), true);
  assert.equal(['tanvi', 'rathod', 'outlook'].some((part) => NAME_PARTS.includes(part)), false);
});
test('DM1', () => assert.equal(standInDomain(11, new Uint8Array(32)), 'example.com'));
test('DM2', () => assert.equal(standInDomain(9, new Uint8Array(32)), 'mail.test'));
test('DM3', () => assert.equal(standInDomain(4, new Uint8Array(32)), 'a.test'));
test('DM4', () => assert.equal(standInDomain(10, new Uint8Array(32)), 'aaaaa.test'));
test('DM5', () => {
  const seed = new Uint8Array(32);
  seed[30] = 1;
  assert.equal(standInDomain(11, seed), 'example.org');
});
test('DM6', () => {
  const seed = new Uint8Array(32).fill(200);
  for (let length = 6; length <= 40; length += 1) {
    const domain = standInDomain(length, seed);
    assert.equal([...domain].length, length);
    assert.equal(domain.endsWith('.test') || /^example\.(com|org|net)$/.test(domain), true);
  }
});
