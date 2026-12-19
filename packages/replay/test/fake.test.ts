import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import fc from 'fast-check';
import type { Capsule, RawCapture } from '@btm/shared';
import { fingerprint, fingerprintsMatch } from '@btm/shared';
import { canonical, fakeCapsule, getAtPath, refake, splitPrefix } from '../src/index.ts';
import { emailStandIn } from '../src/fake/fake-capsule.ts';
import { heroRaw } from './fixtures/hero-raw.ts';

const KEY = new Uint8Array(32).fill(7);

function readS(): Capsule {
  const text = readFileSync(import.meta.dirname + '/../../../fixtures/capsules/hero.sample.json', 'utf8');
  return JSON.parse(text) as Capsule;
}

const segArb = fc.stringMatching(/^[a-z]{3,8}$/u);
const caseArb = fc.constantFrom('lower', 'upper', 'title');
const casedSegmentArb = fc.tuple(segArb, caseArb).map(([segment, casing]) => {
  if (casing === 'upper') return segment.toUpperCase();
  if (casing === 'title') return (segment[0] ?? '').toUpperCase() + segment.slice(1);
  return segment;
});
const localArb = fc.array(casedSegmentArb, { minLength: 1, maxLength: 2 }).map((parts) => parts.join('.'));
const domainCaseArb = fc.constantFrom('lower', 'title');
const titleIf = (segment: string, casing: string): string =>
  casing === 'title' ? (segment[0] ?? '').toUpperCase() + segment.slice(1) : segment;
const domainArb = fc.tuple(
  fc.stringMatching(/^[a-z]{5,10}$/u),
  domainCaseArb,
  fc.constantFrom('com', 'org'),
  domainCaseArb,
).map(([name, nameCasing, suffix, suffixCasing]) => `${titleIf(name, nameCasing)}.${titleIf(suffix, suffixCasing)}`);
const emailArb = fc.tuple(localArb, domainArb).map(([local, domain]) => `${local}@${domain}`);

function rawOf(email: string): RawCapture {
  const raw = heroRaw();
  raw.request.body = { email };
  const tape = raw.dbTape[0];
  const probe = raw.probes[0];
  if (tape === undefined || probe === undefined) throw new Error('fixture shape');
  tape.input.Key = { pk: `ACCT#${email}`, sk: 'ACCOUNT' };
  probe.key = { pk: `ACCT#${canonical(email)}`, sk: 'ACCOUNT' };
  probe.item = { pk: `ACCT#${canonical(email)}`, sk: 'ACCOUNT', userId: 'u_7c1e4a9b2d5f8036' };
  return raw;
}

function rawOf2(a: string, b: string): RawCapture {
  const raw = heroRaw();
  raw.request.body = { email: a, email2: b };
  raw.dbTape = [];
  raw.probes = [];
  return raw;
}

test('FK1', { concurrency: false }, () => {
  fc.assert(fc.property(emailArb, (email) => {
    const capsule = fakeCapsule(rawOf(email), { key: KEY });
    assert.equal(JSON.stringify(capsule).toLowerCase().includes(canonical(email)), false);
  }), { numRuns: 100 });
});

test('FK2', { concurrency: false }, () => {
  fc.assert(fc.property(emailArb, (email) => {
    const capsule = fakeCapsule(rawOf(email), { key: KEY });
    const standIn = capsule.standIns[0];
    assert.equal(standIn?.id, 'v1');
    for (const copy of standIn?.copies ?? []) {
      assert.equal(canonical(splitPrefix(copy.value).rest), standIn.canonical);
    }
  }), { numRuns: 100 });
});

test('FK3', { concurrency: false }, () => {
  const pairArb = fc.tuple(emailArb, emailArb, fc.boolean()).map(([a, other, upper]) => [a, upper ? a.toUpperCase() : other] as const);
  fc.assert(fc.property(pairArb, ([a, b]) => {
    const capsule = fakeCapsule(rawOf2(a, b), { key: KEY });
    const first = capsule.standIns.find((standIn) => standIn.copies.some((copy) => copy.path === 'request.body.email'));
    const second = capsule.standIns.find((standIn) => standIn.copies.some((copy) => copy.path === 'request.body.email2'));
    assert.equal(canonical(a) === canonical(b), first?.id === second?.id);
  }), { numRuns: 100 });
});

test('FK4', { concurrency: false }, () => {
  fc.assert(fc.property(emailArb, (email) => {
    const capsule = fakeCapsule(rawOf(email), { key: KEY });
    for (const standIn of capsule.standIns) {
      for (const copy of standIn.copies) {
        assert.equal(getAtPath(capsule, copy.path), copy.value);
      }
    }
  }), { numRuns: 100 });
});

test('FK5', { concurrency: false }, () => {
  fc.assert(fc.property(emailArb, (email) => {
    const capsule = fakeCapsule(rawOf(email), { key: KEY });
    const copy = capsule.standIns[0]?.copies.find((candidate) => candidate.path === 'request.body.email');
    assert.notEqual(copy, undefined);
    if (copy === undefined) return;
    assert.equal(fingerprintsMatch(fingerprint(copy.value, 'email'), fingerprint(email, 'email')), true);
  }), { numRuns: 100 });
});

test('FK6', () => {
  const capsule = fakeCapsule(heroRaw(), { key: KEY });
  const copies = capsule.standIns.flatMap((standIn) => standIn.copies);
  assert.equal(copies.length, 4);
  assert.deepEqual(copies.map((copy) => [copy.path, copy.role]), [
    ['request.body.email', 'input'],
    ['dbTape[0].input.Key.pk', 'lookup'],
    ['probes[0].key.pk', 'lookup'],
    ['probes[0].item.pk', 'stored'],
  ]);
  assert.match(copies[0]?.value ?? '', /^[A-Z][a-z]{4}\.[A-Z][a-z]{5}@[A-Z][a-z]{6}\.(?:com|org|net)$/u);
});

test('FK8', () => {
  const raw = heroRaw();
  raw.dbTape.push({
    i: 1,
    op: 'GetItem',
    table: 'AppTable',
    input: { Key: { pk: 'USER#u_7c1e4a9b2d5f8036', sk: 'PROFILE' } },
    outcome: {
      kind: 'found',
      item: { pk: 'USER#u_7c1e4a9b2d5f8036', sk: 'PROFILE', userId: 'u_7c1e4a9b2d5f8036', name: 'Kiran Rao' },
    },
  });
  const capsule = fakeCapsule(raw, { key: KEY });
  const item = capsule.dbTape[1]?.outcome.kind === 'found' ? capsule.dbTape[1].outcome.item : null;
  assert.deepEqual(Object.keys(item ?? {}), ['pk', 'sk', 'userId', 'name']);
  assert.match(typeof item?.name === 'string' ? item.name : '', /^[A-Z][a-z]{4} [A-Z][a-z]{2}$/);
  assert.equal(Object.values(item ?? {}).includes(null), false);
  assert.equal(Object.values(item ?? {}).includes(''), false);
});

test('FK9', () => {
  assert.deepEqual(fakeCapsule(heroRaw(), { key: KEY }), fakeCapsule(heroRaw(), { key: KEY }));
});

test('FK10', () => {
  const capsule = fakeCapsule(heroRaw(), { key: KEY });
  const sample = readS();
  assert.equal('raw' in capsule, false);
  assert.deepEqual(capsule.request.headers, sample.request.headers);
  assert.deepEqual(capsule.logs, []);
  assert.deepEqual(Object.keys(capsule), Object.keys(sample));
  assert.deepEqual(Object.keys(capsule.fingerprints), ['request.body.email']);
});

test('FK11', { concurrency: false }, () => {
  fc.assert(fc.property(fc.uint8Array({ minLength: 32, maxLength: 32 }), (key) => {
    const capsule = fakeCapsule(rawOf('kiran.rao@example.com'), { key });
    const local = capsule.standIns[0]?.canonical.split('@')[0] ?? '';
    assert.equal(local.split('.').includes('kiran'), false);
    assert.equal(local.split('.').includes('rao'), false);
  }), { numRuns: 100 });
});

test('emailStandIn replaces supplementary-plane letter runs by code point', () => {
  const standIn = emailStandIn('𐐀𐐁𐐂@example.com', KEY);
  assert.equal(standIn.includes('𐐀'), false);
  assert.equal(standIn.includes('𐐁'), false);
  assert.equal(standIn.includes('𐐂'), false);
  assert.match(standIn, /^[a-z]+@[a-z.]+$/u);
});

test('fakeCapsule escapes object keys in copy paths', () => {
  const raw = heroRaw();
  const key = 'email["x"].part';
  raw.request.body = { [key]: 'alice@example.com' };
  raw.dbTape = [];
  raw.probes = [];
  const capsule = fakeCapsule(raw, { key: KEY });
  const copy = capsule.standIns[0]?.copies[0];
  const expectedPath = 'request.body["email[\\"x\\"].part"]';
  assert.equal(copy?.path, expectedPath);
  assert.equal(getAtPath(capsule, expectedPath), copy?.value);
  const body = capsule.request.body as Record<string, unknown>;
  assert.equal(body[key], copy?.value);
});

test('fakeCapsule rejects stand-ins matching any source email', () => {
  const raw = rawOf2('alpha@example.com', 'vikas@example.org');
  const capsule = fakeCapsule(raw, { key: KEY });
  const sourceEmails = new Set(['alpha@example.com', 'vikas@example.org']);
  assert.equal(
    capsule.standIns.some((standIn) => sourceEmails.has(standIn.canonical)),
    false,
  );
});

test('FK7', () => {
  const raw = heroRaw();
  const capsule = fakeCapsule(raw, { key: KEY });
  const result = refake(capsule, 3);
  const repeated = refake(capsule, 3);
  assert.deepEqual(result, repeated);
  assert.notEqual(result.standIns[0]?.canonical, capsule.standIns[0]?.canonical);
  for (const standIn of result.standIns) {
    for (const copy of standIn.copies) {
      assert.equal(getAtPath(result, copy.path), copy.value);
    }
  }
  const inputCopy = result.standIns[0]?.copies.find((copy) => copy.path === 'request.body.email');
  assert.notEqual(inputCopy, undefined);
  if (inputCopy === undefined) return;
  const rawEmail = (raw.request.body as Record<string, unknown>).email;
  assert.equal(typeof rawEmail, 'string');
  if (typeof rawEmail !== 'string') return;
  assert.equal(
    fingerprintsMatch(fingerprint(inputCopy.value, 'email'), fingerprint(rawEmail, 'email')),
    true,
  );
});

test('fakeCapsule fingerprints body leaves under brackets and array bodies', () => {
  const bracketRaw = heroRaw();
  bracketRaw.request.body = { 'e-mail': 'alice@example.com' };
  bracketRaw.dbTape = [];
  bracketRaw.probes = [];
  assert.deepEqual(Object.keys(fakeCapsule(bracketRaw, { key: KEY }).fingerprints), ['request.body["e-mail"]']);

  const arrayRaw = heroRaw();
  arrayRaw.request.body = [{ email: 'alice@example.com' }];
  arrayRaw.dbTape = [];
  arrayRaw.probes = [];
  assert.deepEqual(Object.keys(fakeCapsule(arrayRaw, { key: KEY }).fingerprints), ['request.body[0].email']);
});
