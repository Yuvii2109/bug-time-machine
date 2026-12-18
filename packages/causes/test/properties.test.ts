import { test } from 'node:test';
import assert from 'node:assert/strict';
import { propertiesOf, rowOutcome } from '../src/index.ts';

test('PP1', () => {
  assert.deepEqual(propertiesOf('Ashok.Bhadra@Example.com'), ['capital']);
});

test('PP2', () => {
  assert.deepEqual(propertiesOf('ashok.bhadra@example.com '), ['edge-space']);
});

test('PP3', () => {
  assert.deepEqual(propertiesOf(' ASHOK@EXAMPLE.COM'), ['capital', 'edge-space']);
});

test('PP4', () => {
  assert.deepEqual(propertiesOf('Jose\u{0301}@example.com'), ['capital', 'nfd']);
});

test('PP5', () => {
  assert.deepEqual(propertiesOf('ashok@example.com'), []);
});

test('RO1', () => {
  assert.equal(rowOutcome({ runs: 0 }), 'n/a');
});

test('RO2', () => {
  assert.equal(rowOutcome({ runs: 8, failed: 8 }), 'fails');
});

test('RO3', () => {
  assert.equal(rowOutcome({ runs: 8, passed: 8 }), 'passes');
});

test('RO4', () => {
  assert.equal(rowOutcome({ runs: 8, differentFailure: 8 }), 'fails-differently');
});

test('RO5', () => {
  assert.equal(rowOutcome({ runs: 8, inconclusive: 8 }), 'inconclusive');
});

test('RO6', () => {
  assert.equal(rowOutcome({ runs: 8, failed: 4, passed: 4 }), 'mixed');
});

test('a byte order mark (U+FEFF) at either end is not an edge space', () => {
  assert.deepEqual(propertiesOf('\u{FEFF}ashok@example.com'), []);
  assert.deepEqual(propertiesOf('ashok@example.com\u{FEFF}'), []);
});

test('a no-break space (U+00A0) at either end is an edge space', () => {
  assert.deepEqual(propertiesOf('\u{00A0}ashok@example.com'), ['edge-space']);
  assert.deepEqual(propertiesOf('ashok@example.com\u{00A0}'), ['edge-space']);
});
