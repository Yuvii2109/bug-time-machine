import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NAME_PARTS, standInDomain } from '../src/index.ts';

test('ND1', () => {
  for (const part of NAME_PARTS) {
    assert.match(part, /^[a-z]{3,8}$/);
  }
});

test('ND2', () => {
  assert.equal(new Set(NAME_PARTS).size, 40);
  assert.equal(NAME_PARTS.length, 40);
});

test('ND3', () => {
  const counts = [3, 4, 5, 6, 7, 8].map((length) => NAME_PARTS.filter((part) => part.length === length).length);
  assert.deepEqual(counts, [7, 7, 7, 7, 6, 6]);
});

test('ND4', () => {
  assert.equal(NAME_PARTS.includes('ashok') && NAME_PARTS.includes('bhadra'), true);
  assert.equal(['tanvi', 'rathod', 'outlook'].some((part) => NAME_PARTS.includes(part)), false);
});

test('DM1', () => {
  assert.equal(standInDomain(11, new Uint8Array(32)), 'example.com');
});

test('DM2', () => {
  assert.equal(standInDomain(9, new Uint8Array(32)), 'mail.test');
});

test('DM3', () => {
  assert.equal(standInDomain(4, new Uint8Array(32)), 'a.test');
});

test('DM4', () => {
  assert.equal(standInDomain(10, new Uint8Array(32)), 'aaaaa.test');
});

test('DM5', () => {
  const s = new Uint8Array(32);
  s[30] = 1;
  assert.equal(standInDomain(11, s), 'example.org');
});

test('DM6', () => {
  for (let L = 6; L <= 40; L += 1) {
    const domain = standInDomain(L, new Uint8Array(32).fill(200));
    assert.equal([...domain].length, L);
    assert.equal(domain.endsWith('.test') || /^example\.(?:com|org|net)$/.test(domain), true);
  }
});
