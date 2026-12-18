import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EMAIL_IDENTITY_FLIPS, EMAIL_SHAPE_FLIPS } from '../src/index.ts';

function flipOf(id: string) {
  const flip = [...EMAIL_SHAPE_FLIPS, ...EMAIL_IDENTITY_FLIPS].find((candidate) => candidate.id === id);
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

test('X8', () => {
  assert.equal(flipOf('shorter-local').apply('ashok.bhadra@example.com'), 'ashok@example.com');
});

test('X9', () => {
  assert.equal(flipOf('other-domain').apply('ashok.bhadra@example.com'), 'ashok.bhadra@mail.test');
});

test('X10', () => {
  assert.equal(flipOf('plus-tag').apply('ashok.bhadra@example.com'), 'ashok.bhadra+news@example.com');
});

test('X11', () => {
  assert.equal(flipOf('plus-tag').apply('ashok+x@example.com'), null);
});

test('X12', () => {
  assert.equal(flipOf('digits').apply('ashok.bhadra@example.com'), 'ashok.bhadra42@example.com');
});

test('X13', () => {
  assert.equal(flipOf('shorter-local').apply('ashok@example.com'), 'ash@example.com');
});

test('X14', () => {
  assert.equal(flipOf('shorter-local').apply('a@example.com'), null);
});

test('X15', () => {
  assert.equal(flipOf('other-domain').apply('ashok@mail.test'), 'ashok@post.test');
});

test('shorter-local is n/a when dropping the last segment would leave an empty local part', () => {
  // Not in the card (rule 2 only names the unchanged case): `@example.com` is no email, so the flip does not apply.
  for (const email of ['.ashok@example.com', '_ashok@example.com', '-ashok@example.com']) {
    assert.equal(flipOf('shorter-local').apply(email), null, email);
  }
});

