import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { CauseReport, CauseRow } from '@btm/shared';
import { computeRules, headline, rowNote } from '../src/index.ts';

function readH(): CauseReport {
  return JSON.parse(
    readFileSync(import.meta.dirname + '/../../../fixtures/reports/hero.sample.json', 'utf8'),
  ) as CauseReport;
}

test('RU1', () => {
  const H = readH();
  assert.deepEqual(computeRules(H.rows), H.rules);
});

test('RU2', () => {
  const H = readH();
  assert.deepEqual(
    H.rows.map((row) => rowNote(row, H.rules, H.rows)),
    H.rows.map((row) => row.note),
  );
});

test('RU3', () => {
  const H = readH();
  assert.deepEqual(headline(H.rules, H.rows, 'email', 8), H.headline);
});

test('RU4', () => {
  const rows: CauseRow[] = [{
    flip: 'as-reported',
    label: 'As reported (3 capitals)',
    group: 'as-reported',
    casing: null,
    param: null,
    runs: 8,
    failed: 4,
    passed: 4,
    differentFailure: 0,
    inconclusive: 0,
    outcome: 'mixed',
    note: '',
    properties: ['capital'],
  }];
  assert.deepEqual(headline(computeRules(rows), rows, 'email', 8), [
    'No single change we tried explains every failure.',
  ]);
});
