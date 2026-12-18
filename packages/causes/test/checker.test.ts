import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { BedrockInput, CauseReport } from '@btm/shared';
import { checkWording } from '../src/checker.ts';

function readH(): CauseReport {
  return JSON.parse(
    readFileSync(import.meta.dirname + '/../../../fixtures/reports/hero.sample.json', 'utf8'),
  ) as CauseReport;
}

function inputOf(report: CauseReport): BedrockInput {
  assert.ok(report.wording !== null);
  return report.wording.input;
}

test('K1', () => {
  const H = readH();
  assert.deepEqual(checkWording(H.wording?.reply ?? null, inputOf(H)), { accepted: true, rejectedBecause: null });
});

test('K2', () => {
  const H = readH();
  assert.deepEqual(checkWording('Sign-in failed in all 64 of 64 replays with a capital letter.', inputOf(H)), { accepted: true, rejectedBecause: null });
});

test('K3', () => {
  const H = readH();
  assert.deepEqual(checkWording('Sign-in failed in 12 replays with a capital letter.', inputOf(H)), { accepted: false, rejectedBecause: 'number 12 is not in the table' });
});

test('K4', () => {
  const H = readH();
  assert.deepEqual(checkWording('This proves that capitals break sign-in.', inputOf(H)), { accepted: false, rejectedBecause: "word 'proves' is not allowed" });
});

test('K5', () => {
  const H = readH();
  assert.deepEqual(checkWording('Sign-in fails whenever the email has a capital letter.', inputOf(H)), { accepted: false, rejectedBecause: "word 'whenever' is not allowed" });
});

test('K6', () => {
  const H = readH();
  assert.deepEqual(checkWording('Accents in the email cause the failure.', inputOf(H)), { accepted: false, rejectedBecause: "property word 'accents' is not in the table" });
});

test('K7', () => {
  const H = readH();
  assert.deepEqual(checkWording('Sign-in failed for 1 in 3 users.', inputOf(H)), { accepted: false, rejectedBecause: 'number 1 is not in the table' });
});

test('K8', () => {
  const H = readH();
  assert.deepEqual(checkWording('', inputOf(H)), { accepted: false, rejectedBecause: 'empty reply' });
  assert.deepEqual(checkWording('   ', inputOf(H)), { accepted: false, rejectedBecause: 'empty reply' });
});

test('K9', () => {
  const H = readH();
  assert.deepEqual(checkWording('x'.repeat(601), inputOf(H)), { accepted: false, rejectedBecause: 'longer than 600 characters' });
});

test('K10', () => {
  const H = readH();
  assert.deepEqual(checkWording('The Proof is in the replays.', inputOf(H)), { accepted: false, rejectedBecause: "word 'proof' is not allowed" });
});

test('K11', () => {
  const H = readH();
  assert.deepEqual(checkWording('Uppercase emails fail; lowercase ones work.', inputOf(H)), { accepted: true, rejectedBecause: null });
});

test('K12', () => {
  const H = readH();
  assert.deepEqual(checkWording('Changing the domain or adding digits made no difference.', inputOf(H)), { accepted: true, rejectedBecause: null });
});

test('K13', () => {
  const H = readH();
  assert.deepEqual(checkWording(null, inputOf(H)), { accepted: false, rejectedBecause: 'empty reply' });
});
