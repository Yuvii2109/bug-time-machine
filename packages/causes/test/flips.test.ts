import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EMAIL_SHAPE_FLIPS } from '../src/index.ts';

function flipOf(id: string) {
  const flip = EMAIL_SHAPE_FLIPS.find((candidate) => candidate.id === id);
  assert.notEqual(flip, undefined);
  if (flip === undefined) throw new Error('missing flip');
  return flip;
}

test('X1', () => {
  assert.equal(flipOf('lower').apply('Ashok.Bhadra@Example.com'), 'ashok.bhadra@example.com');
});

test('X2', () => {
  assert.equal(flipOf('upper').apply('Ashok.Bhadra@Example.com'), 'ASHOK.BHADRA@EXAMPLE.COM');
});

test('X3', () => {
  assert.equal(flipOf('first-capital-only').apply('Ashok.Bhadra@Example.com'), 'Ashok.bhadra@example.com');
});

test('X4', () => {
  assert.equal(flipOf('domain-capitals-only').apply('Ashok.Bhadra@Example.com'), 'ashok.bhadra@Example.com');
});

test('X5', () => {
  assert.equal(flipOf('lower-trailing-space').apply('Ashok.Bhadra@Example.com'), 'ashok.bhadra@example.com ');
});

test('X6', () => {
  assert.equal(flipOf('lower-leading-space').apply('Ashok.Bhadra@Example.com'), ' ashok.bhadra@example.com');
});

test('X7', () => {
  const input = 'Ashok.Bhadra@Example.com';
  for (const id of ['trim', 'to-nfd', 'to-nfc']) {
    assert.equal(flipOf(id).apply(input), input);
  }
});
