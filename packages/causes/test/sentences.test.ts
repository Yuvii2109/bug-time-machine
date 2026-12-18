import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { Capsule, CauseReport } from '@btm/shared';
import { linkDiff, notTested, probeLine } from '../src/index.ts';

function readH(): CauseReport {
  return JSON.parse(
    readFileSync(import.meta.dirname + '/../../../fixtures/reports/hero.sample.json', 'utf8'),
  ) as CauseReport;
}

function readS(): Capsule {
  return JSON.parse(
    readFileSync(import.meta.dirname + '/../../../fixtures/capsules/hero.sample.json', 'utf8'),
  ) as Capsule;
}

test('SE1', () => {
  assert.equal(
    linkDiff(readS(), 'request.body.email'),
    'sign-up stored the email in lowercase; sign-in looked it up with 3 capitals.',
  );
});

test('SE2', () => {
  assert.equal(
    probeLine(readS()),
    'At crash time we checked 2 spellings: as typed (not found), lowercase (found).',
  );
});

test('SE3', () => {
  const H = readH();
  assert.deepEqual(notTested(H.rows, []), H.notTested);
});

test('SE4', () => {
  const H = readH();
  assert.deepEqual(notTested(H.rows, ['ALL UPPERCASE: not run (time budget)']), [
    'Decomposed accents (NFD): no accents in this value',
    'ALL UPPERCASE: not run (time budget)',
    'Combinations of two changes, except lowercase plus a space at one end.',
  ]);
});

test('SE5', () => {
  const capsule = readS();
  const standIn = capsule.standIns[0];
  if (standIn === undefined) throw new Error('missing test stand-in');
  const input = standIn.copies.find((copy) => copy.role === 'input');
  if (input === undefined) throw new Error('missing test input');
  input.value = 'ashok.bhadra@example.com';
  assert.equal(linkDiff(capsule, 'request.body.email'), null);
});

test('SE6', () => {
  const capsule = readS();
  capsule.probes = [];
  assert.equal(probeLine(capsule), null);
});
