import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { CauseReport } from '@btm/shared';
import { formatCausesTable, parseCausesArgs } from '../src/format.ts';
import { VERDICT_TEXT } from '@btm/shared';

function readH(): CauseReport {
  return JSON.parse(
    readFileSync(`${import.meta.dirname}/../../../fixtures/reports/hero.sample.json`, 'utf8'),
  ) as CauseReport;
}

test('LT1 formatCausesTable returns 22 lines', () => {
  assert.equal(formatCausesTable(readH()).length, 22);
});

test('LT2 formatCausesTable formats the verdict line', () => {
  assert.equal(
    formatCausesTable(readH())[0],
    'Verdict: Reproduced with stand-ins. Control 3/3: NO_SUCH_ID @ signIn, apps/darwaza-api/src/auth/signin.ts:14',
  );
});

test('LT3 formatCausesTable formats the first row', () => {
  assert.equal(formatCausesTable(readH())[1], 'As reported (3 capitals)' + ' '.repeat(16) + '8/8    ');
});

test('LT4 formatCausesTable formats a passing row', () => {
  assert.equal(formatCausesTable(readH())[2], 'All lowercase' + ' '.repeat(27) + '0/8    fixes it');
});

test('LT5 formatCausesTable formats an n/a row', () => {
  assert.equal(
    formatCausesTable(readH())[8],
    'Decomposed accents (NFD)' + ' '.repeat(16) + 'n/a    no accents in this value',
  );
});

test('LT6 formatCausesTable formats an identity row', () => {
  assert.equal(
    formatCausesTable(readH())[9],
    'Shorter local part, recorded casing' + ' '.repeat(5) + '8/8    no effect',
  );
});

test('LT7 formatCausesTable includes headline lines', () => {
  const lines = formatCausesTable(readH());
  const report = readH();
  assert.deepEqual([lines[17], lines[20]], [report.headline[0], report.headline[3]]);
});

test('LT8 formatCausesTable ends with replay timing', () => {
  assert.equal(formatCausesTable(readH())[21], '123 replays in 412 ms');
});

test('LT9 formatCausesTable formats a code-changed report', () => {
  const report = readH();
  const changed: CauseReport = {
    ...report,
    verdict: 'code-changed',
    verdictText: VERDICT_TEXT['code-changed'],
    control: { runs: 3, sameFailure: 0, signature: 'NO_SUCH_ID @ unknown' },
    rows: [],
    headline: [],
    totalReplays: 3,
    ms: 5,
  };
  assert.deepEqual(formatCausesTable(changed), [
    'Verdict: Not analysed: the code changed since this was captured. Control 0/3: NO_SUCH_ID @ unknown',
    '3 replays in 5 ms',
  ]);
});

test('LA1 parseCausesArgs accepts one capsule file', () => {
  assert.deepEqual(parseCausesArgs(['fixtures/capsules/hero.json']), {
    file: 'fixtures/capsules/hero.json',
    json: false,
  });
});

test('LA2 parseCausesArgs accepts --json', () => {
  assert.deepEqual(parseCausesArgs(['x.json', '--json']), { file: 'x.json', json: true });
});

test('LA3 parseCausesArgs rejects no arguments', () => {
  assert.equal(parseCausesArgs([]), null);
});

test('LA4 parseCausesArgs rejects unknown output format', () => {
  assert.equal(parseCausesArgs(['x.json', '--yaml']), null);
});

test('LA5 parseCausesArgs rejects an option as the file', () => {
  assert.equal(parseCausesArgs(['--json']), null);
});
