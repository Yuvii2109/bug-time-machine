/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Capsule, StandIn } from '@btm/shared';
import {
  fingerprintLines,
  requestLine,
  roleWord,
  sha7,
  standInRows,
  standInSummary,
  whereItFailed,
} from '../src/ticket/view.ts';

const CF4 = 'email · 24 chars · 3 capitals (at word starts) · no edge spaces · Latin script · shape Xx+.Xx+@Xx+.x+';
const SECRET: StandIn = {
  id: 'v2',
  kind: 'secret',
  canonical: '[DROPPED]',
  kept: [],
  notKept: ['everything (dropped)'],
  copies: [{ path: 'request.body.otp', role: 'input', value: '[DROPPED]', shape: null }],
};

function loadSampleCapsule(): Capsule {
  return JSON.parse(
    readFileSync(fileURLToPath(new URL('../../../fixtures/capsules/hero.sample.json', import.meta.url)), 'utf8'),
  ) as Capsule;
}

test('VW1', () => {
  const S = loadSampleCapsule();
  assert.equal(sha7(S.gitSha), '3f9c2e1');
});

test('VW2', () => {
  assert.equal(sha7('unknown'), 'unknown');
});

test('VW3', () => {
  assert.equal(sha7('3F9C2E1A7B4D5E6F8091A2B3C4D5E6F708192A3B'), 'unknown');
});

test('VW4', () => {
  const S = loadSampleCapsule();
  assert.equal(whereItFailed(S), 'signIn, apps/darwaza-api/src/auth/signin.ts:14');
});

test('VW5', () => {
  const S = loadSampleCapsule();
  assert.equal(whereItFailed({ ...S, site: null }), 'unknown');
});

test('VW6', () => {
  const S = loadSampleCapsule();
  assert.equal(requestLine(S), 'POST /api/app/signin → 404 NO_SUCH_ID');
});

test('VW7', () => {
  const S = loadSampleCapsule();
  assert.equal(requestLine({ ...S, response: { statusCode: 500, code: null } }), 'POST /api/app/signin → 500');
});

test('VW8', () => {
  const S = loadSampleCapsule();
  assert.deepEqual(fingerprintLines(S), [{ path: 'request.body.email', text: CF4 }]);
});

test('VW9', () => {
  const S = loadSampleCapsule();
  assert.deepEqual(fingerprintLines({ ...S, fingerprints: {} }), []);
});

test('VW10', () => {
  assert.deepEqual((['input', 'lookup', 'stored'] as const).map(roleWord), ['Typed', 'Looked up', 'Stored']);
});

test('VW11', () => {
  const S = loadSampleCapsule();
  assert.deepEqual(standInRows(S), [
    { where: 'request.body.email', role: 'Typed', value: 'Ashok.Bhadra@Example.com' },
    { where: 'dbTape[0].input.Key.pk', role: 'Looked up', value: 'ACCT#Ashok.Bhadra@Example.com' },
    { where: 'probes[0].key.pk', role: 'Looked up', value: 'ACCT#ashok.bhadra@example.com' },
    { where: 'probes[0].item.pk', role: 'Stored', value: 'ACCT#ashok.bhadra@example.com' },
  ]);
});

test('VW12', () => {
  const S = loadSampleCapsule();
  assert.deepEqual(standInSummary(S), [
    'We swapped your email for a fake one with the same shape.',
    'Fake value: Ashok.Bhadra@Example.com',
    "Kept: total length, each part's length, capitals pattern, dots, plus-tag, digit count, script, name↔email link.",
    'Not kept: actual letters, real provider.',
  ]);
});

test('VW13', () => {
  const S = loadSampleCapsule();
  assert.deepEqual(standInSummary({ ...S, standIns: [SECRET] }), [
    'We dropped a secret value. It was never stored.',
  ]);
});

test('VW14', () => {
  const S = loadSampleCapsule();
  assert.deepEqual(standInSummary({ ...S, standIns: [] }), []);
});
