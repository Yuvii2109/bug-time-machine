/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { CauseReport } from '@btm/shared';
import { causeRowsForDisplay, failedHeader, failedText } from '../src/ticket/causes.ts';
import type { CauseDisplayRow } from '../src/ticket/causes.ts';

function loadSampleReport(): CauseReport {
  return JSON.parse(
    readFileSync(fileURLToPath(new URL('../../../fixtures/reports/hero.sample.json', import.meta.url)), 'utf8'),
  ) as CauseReport;
}

function labels(rows: readonly CauseDisplayRow[]): string[] {
  return rows.map((r) => r.label);
}

test('CV1', () => {
  const R = loadSampleReport();
  assert.deepEqual(labels(causeRowsForDisplay(R.rows)), [
    'As reported (3 capitals)',
    'All lowercase',
    'ALL UPPERCASE',
    'Capital on first letter only',
    'Capital in domain only',
    'Lowercase + trailing space',
    'Lowercase + leading space',
    'Shorter local part / other domain / +tag / digits (both linked copies, each casing)',
    'Decomposed accents (NFD)',
  ]);
});

test('CV2', () => {
  const R = loadSampleReport();
  assert.deepEqual(
    causeRowsForDisplay(R.rows).map((r) => [r.failed, r.note, r.strong]),
    [
      ['8/8', '', false],
      ['0/8', 'fixes it', true],
      ['8/8', '', false],
      ['8/8', '', false],
      ['8/8', '', false],
      ['8/8', 'also breaks it', false],
      ['8/8', 'also breaks it', false],
      ['same as the casing they had', 'no effect', false],
      ['n/a', 'no accents in this value', false],
    ],
  );
});

test('CV3', () => {
  const R = loadSampleReport();
  const modified = R.rows.map((r, i) => (i === 9 ? { ...r, note: '' } : r));
  const out = causeRowsForDisplay(modified);
  assert.equal(out.length, 16);
  assert.equal(out[7]?.label, 'Shorter local part, recorded casing');
  assert.equal(out[14]?.label, 'Digits, lowercase');
  assert.equal(out[15]?.label, 'Decomposed accents (NFD)');
});

test('CV4', () => {
  const R = loadSampleReport();
  const thursday = R.rows.filter((r) => r.group !== 'identity');
  const out = causeRowsForDisplay(thursday);
  assert.equal(out.length, 8);
  const cv1 = [
    'As reported (3 capitals)',
    'All lowercase',
    'ALL UPPERCASE',
    'Capital on first letter only',
    'Capital in domain only',
    'Lowercase + trailing space',
    'Lowercase + leading space',
    'Decomposed accents (NFD)',
  ];
  assert.deepEqual(labels(out), cv1);
});

test('CV5', () => {
  const R = loadSampleReport();
  const row = R.rows[0];
  assert.ok(row !== undefined);
  assert.equal(failedText({ ...row, failed: 6, differentFailure: 2 }), '6/8 · 2 failed differently');
});

test('CV6', () => {
  const R = loadSampleReport();
  const r1 = R.rows[1];
  const r0 = R.rows[0];
  assert.ok(r1 !== undefined && r0 !== undefined);
  assert.equal(failedText({ ...r1, passed: 0, inconclusive: 8 }), '0/8 · 8 inconclusive');
  assert.equal(
    failedText({ ...r0, failed: 4, differentFailure: 2, inconclusive: 2 }),
    '4/8 · 2 failed differently · 2 inconclusive',
  );
});

test('CV7', () => {
  assert.equal(failedHeader(8), 'Failed (8 stand-in names each)');
  assert.equal(failedHeader(1), 'Failed (1 stand-in name each)');
});

test('CV8', () => {
  const R = loadSampleReport();
  const filtered = R.rows.filter((r) => r.flip !== 'plus-tag' && r.flip !== 'digits');
  const out = causeRowsForDisplay(filtered);
  assert.equal(out.length, 9);
  assert.equal(out[7]?.label, 'Shorter local part / other domain (both linked copies, each casing)');
});
