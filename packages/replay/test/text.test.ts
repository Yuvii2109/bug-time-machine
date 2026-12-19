import { test } from 'node:test';
import assert from 'node:assert/strict';
import fc from 'fast-check';
import type { Capsule } from '@btm/shared';
import { fingerprint, fingerprintsMatch } from '@btm/shared';
import { fakeCapsule, getAtPath, refake, textStandIn } from '../src/index.ts';
import { heroRaw } from './fixtures/hero-raw.ts';

const KEY = new Uint8Array(32).fill(7);
const V = '\u{0930}\u{093e}\u{0939}\u{0941}\u{0932} \u{0936}\u{0930}\u{094d}\u{092e}\u{093e}';

function fakeBodyField(field: string, value: string): Capsule {
  const raw = heroRaw();
  const body = raw.request.body;
  if (body === null || typeof body !== 'object' || Array.isArray(body)) throw new Error('fixture shape');
  body[field] = value;
  return fakeCapsule(raw, { key: KEY });
}

function copyAt(capsule: Capsule, field: string): string {
  const value = getAtPath(capsule, `request.body.${field}`);
  assert.equal(typeof value, 'string');
  return typeof value === 'string' ? value : '';
}

test('TX1', () => {
  const copy = copyAt(fakeBodyField('name', V), 'name');
  assert.equal([...copy].length, 11);
  assert.match(copy, /^[\u{0900}-\u{097F} ]+$/u);
  assert.equal(copy === V, false);
});

test('TX2', () => {
  const copy = copyAt(fakeBodyField('name', V), 'name');
  assert.equal(fingerprintsMatch(fingerprint(copy, 'text'), fingerprint(V, 'text')), true);
});

test('TX3', () => {
  const copy = copyAt(fakeBodyField('name', 'Kiran Rao'), 'name');
  assert.match(copy, /^[A-Z][a-z]{4} [A-Z][a-z]{2}$/);
  assert.equal(copy === 'Kiran Rao', false);
});

test('TX4', () => {
  const copy = copyAt(fakeBodyField('phone', '+91 98765 43210'), 'phone');
  assert.match(copy, /^\+91 9[1-9]{4} [1-9]{4}0$/);
});

test('TX5', () => {
  const v = copyAt(fakeBodyField('name', 'Jose\u{0301}'), 'name');
  assert.equal(v === v.normalize('NFD'), true);
  assert.equal(v !== v.normalize('NFC'), true);
  assert.equal(fingerprintsMatch(fingerprint(v, 'text'), fingerprint('Jose\u{0301}', 'text')), true);
});

test('TX6', () => {
  assert.equal(textStandIn('\u{0142}ukasz', new Uint8Array(6)), null);
  assert.equal(copyAt(fakeBodyField('name', '\u{0141}ukasz'), 'name'), '[DROPPED]');
});

test('TX7', () => {
  const input = '\u{0b95}\u{0bae}\u{0bb2}\u{0bbe}';
  const copy = copyAt(fakeBodyField('name', input), 'name');
  assert.equal([...copy].length, 4);
  assert.equal([...copy].every((character) => {
    const point = character.codePointAt(0) ?? 0;
    return point >= 0x0b80 && point <= 0x0bff;
  }), true);
  assert.equal(copy === input, false);
});

test('TX8', { concurrency: false }, () => {
  const nameArb = fc.tuple(fc.stringMatching(/^[a-z]{1,5}$/), fc.stringMatching(/^[a-z]{1,6}$/))
    .map(([first, second]) => `${first} ${second}`);
  fc.assert(fc.property(nameArb, (name) => {
    const copy = copyAt(fakeBodyField('name', name), 'name');
    assert.equal(copy.toLowerCase() === name.toLowerCase(), false);
    assert.equal([...copy].length, [...name].length);
  }), { numRuns: 100 });
});

test('TX9', () => {
  const c = fakeBodyField('name', V);
  const first = refake(c, 3);
  const second = refake(c, 3);
  assert.deepEqual(first, second);
  const before = c.standIns.find((standIn) => standIn.kind === 'text');
  assert.notEqual(before, undefined);
  const after = first.standIns.find((standIn) => standIn.id === before?.id);
  assert.notEqual(after?.canonical, before?.canonical);
  const value = getAtPath(first, 'request.body.name');
  assert.equal(typeof value, 'string');
  if (typeof value !== 'string') return;
  assert.equal([...value].length, 11);
  assert.match(value, /^[\u{0900}-\u{097F} ]+$/u);
});
