/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { BedrockWording, CauseReport, HonestCard } from '@btm/shared';
import {
  bedrockChipText,
  bedrockInputText,
  causeRowsForDisplay,
  controlLine,
  factLines,
  failedHeader,
  failedText,
  labelled,
  replaysLine,
  shaNote,
  showHonest,
  showWording,
} from '../src/ticket/causes.ts';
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

test('CV9', () => {
  const R = loadSampleReport();
  assert.equal(controlLine(R), 'Control: 3/3 same failure, NO_SUCH_ID @ signIn, apps/darwaza-api/src/auth/signin.ts:14');
});

test('CV10', () => {
  const R = loadSampleReport();
  assert.equal(
    controlLine({ ...R, control: { runs: 3, sameFailure: 1, signature: 'HTTP_500 @ unknown' } }),
    'Control: 1/3 same failure, HTTP_500 @ unknown',
  );
});

test('CV11', () => {
  const R = loadSampleReport();
  assert.equal(replaysLine(R), 'Replays run: 123 (3 control + 120 with one change each).');
  assert.equal(replaysLine({ ...R, totalReplays: 3 }), 'Replays run: 3 (control only).');
});

test('CV12', () => {
  const R = loadSampleReport();
  assert.equal(shaNote(R), null);
  assert.equal(
    shaNote({
      ...R,
      sha: {
        capsule: '3f9c2e1a7b4d5e6f8091a2b3c4d5e6f708192a3b',
        analyzer: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
        same: false,
      },
    }),
    'Captured at commit 3f9c2e1; analysed at commit aaaaaaa.',
  );
});

test('CV13', () => {
  const R = loadSampleReport();
  assert.equal(
    labelled('Link diff', R.linkDiff),
    'Link diff: sign-up stored the email in lowercase; sign-in looked it up with 3 capitals.',
  );
  assert.equal(labelled('Link diff', null), null);
});

test('CV14', () => {
  const R = loadSampleReport();
  assert.equal(
    labelled('Shadow probe', R.probeLine),
    'Shadow probe: At crash time we checked 2 spellings: as typed (not found), lowercase (found).',
  );
});

test('BC1', () => {
  const R = loadSampleReport();
  assert.equal(showWording(R), true);
});

test('BC2', () => {
  const R = loadSampleReport();
  const W = R.wording as BedrockWording;
  assert.equal(showWording({ ...R, wording: null }), false);
  assert.equal(
    showWording({
      ...R,
      wording: { ...W, accepted: false, rejectedBecause: 'number 12 is not in the table', shown: R.sentence },
    }),
    false,
  );
  assert.equal(
    showWording({
      ...R,
      wording: { ...W, reply: null, accepted: false, rejectedBecause: 'timeout after 4000 ms', shown: R.sentence },
    }),
    false,
  );
});

test('BC3', () => {
  const R = loadSampleReport();
  assert.equal(bedrockChipText(R), 'Worded by Amazon Bedrock · checked against 123 replays');
});

test('BC4', () => {
  const R = loadSampleReport();
  assert.deepEqual(bedrockInputText(R)?.split('\n').slice(0, 3), [
    '{',
    '  "field": "email",',
    '  "verdict": "reproduced",',
  ]);
  assert.equal(bedrockInputText({ ...R, wording: null }), null);
});

const H: HonestCard = {
  title: 'Not reproduced with stand-ins (0/8). No flip changes anything.',
  lines: [
    'A value-based rule is likely. Checking it needs the real email domain, which we never stored.',
    'Kept: length, capitals, dots, script. Not kept: the actual domain.',
  ],
  facts: [
    { label: 'public webmail', value: 'no' },
    { label: 'reserved/test domain', value: 'no' },
    { label: 'matched a value list the app registered', value: 'yes' },
  ],
  kept: ['length', 'capitals', 'dots', 'script'],
  notKept: ['the actual domain'],
  nextStep: 'Next step: check value-based rules on this path (blocklists, allowlists).',
};

test('HC1', () => {
  assert.deepEqual(factLines(H), [
    'public webmail: no',
    'reserved/test domain: no',
    'matched a value list the app registered: yes',
  ]);
});

test('HC2', () => {
  assert.deepEqual(factLines({ ...H, facts: [] }), []);
});

test('HC3', () => {
  const R = loadSampleReport();
  assert.equal(showHonest(R), false);
  assert.equal(showHonest({ ...R, verdict: 'needs-real-value', honest: H }), true);
  assert.equal(showHonest({ ...R, verdict: 'needs-real-value', honest: null }), false);
});
