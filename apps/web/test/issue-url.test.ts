/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import type { Step, Ticket } from '@btm/shared';
import { issueUrl } from '../src/issue-url.ts';

const PAGE = 'https://d111111abcdef8.cloudfront.net/';

function loadSample(): Ticket {
  return JSON.parse(
    readFileSync(fileURLToPath(new URL('../../../fixtures/tickets/hero.sample.json', import.meta.url)), 'utf8'),
  ) as Ticket;
}

function body(u: string): string {
  const idx = u.indexOf('&body=');
  if (idx === -1) return '';
  return decodeURIComponent(u.slice(idx + '&body='.length));
}

const BODY1 = [
  'Captured by Bug Time Machine. Fingerprints and counts only, no personal data.',
  '',
  '**Signature:** `NO_SUCH_ID @ signIn, apps/darwaza-api/src/auth/signin.ts:14`',
  '**Where it failed:** https://github.com/ORG/REPO/blob/3f9c2e1a7b4d5e6f8091a2b3c4d5e6f708192a3b/apps/darwaza-api/src/auth/signin.ts#L14',
  '**Ticket:** https://d111111abcdef8.cloudfront.net/#/ticket/4bf92f3577b34da6a3ce929d0e0e4736',
  '',
  '**Input fingerprints**',
  '- `request.body.email`: email · 24 chars · 3 capitals (at word starts) · no edge spaces · Latin script · shape Xx+.Xx+@Xx+.x+',
  '',
  '**Steps (oldest first)**',
  '1. Opened /',
  '2. Clicked "Sign in" (link)',
  '3. Opened /signin',
  '4. Entered "Email" (email: 24 chars · 3 capitals)',
  '5. Clicked "Sign in" (button)',
  '6. POST /api/app/signin → 404 in 187 ms',
  '7. App flagged NO_SUCH_ID',
  '',
  '**Possible causes:** Reproduced with stand-ins.',
  '- Every replay with a capital letter in the email failed (8 kinds of change × 8 names = 64/64).',
  '- Every replay with a space at either end failed (16/16).',
  '- Every all-lowercase replay with no edge spaces passed (40/40).',
  '- Length, domain, +tag and digits made no difference.',
  '',
  '**Replay on a laptop**',
  'npm run btm -- pull 4bf92f3577b34da6a3ce929d0e0e4736',
  'npm run btm -- replay 4bf92f3577b34da6a3ce929d0e0e4736',
].join('\n');

test('U1: issueUrl starts with expected GitHub new-issue URL and title', () => {
  const T = loadSample();
  const u1 = issueUrl(T, PAGE, 'ORG/REPO');
  assert.ok(u1.startsWith('https://github.com/ORG/REPO/issues/new?title=BTM%3A%20NO_SUCH_ID%20%40%20signIn'));
});

test('U2: body contains none of Ashok, ashok, Bhadra, bhadra', () => {
  const T = loadSample();
  const b = body(issueUrl(T, PAGE, 'ORG/REPO'));
  for (const forbidden of ['Ashok', 'ashok', 'Bhadra', 'bhadra']) {
    assert.ok(!b.includes(forbidden), `Expected body not to contain ${forbidden}`);
  }
});

test('U3: body contains fingerprint description and pull command', () => {
  const T = loadSample();
  const b = body(issueUrl(T, PAGE, 'ORG/REPO'));
  assert.ok(b.includes('email · 24 chars · 3 capitals (at word starts)'));
  assert.ok(b.includes('npm run btm -- pull 4bf92f3577b34da6a3ce929d0e0e4736'));
});

test('UX1: body matches BODY1 and U1.length is 1844', () => {
  const T = loadSample();
  const u1 = issueUrl(T, PAGE, 'ORG/REPO');
  assert.equal(body(u1), BODY1);
  assert.equal(u1.length, 1844);
});

test('UX2: episode null renders No steps were sent.', () => {
  const T = loadSample();
  const b = body(issueUrl({ ...T, episode: null }, PAGE, 'ORG/REPO'));
  assert.ok(b.includes('**Steps (oldest first)**\nNo steps were sent.\n\n**Possible causes:**'));
});

test('UX3: analysis null renders Not analysed yet. with no headline bullets', () => {
  const T = loadSample();
  const b = body(issueUrl({ ...T, analysis: null }, PAGE, 'ORG/REPO'));
  assert.ok(b.includes('**Possible causes:** Not analysed yet.\n\n**Replay on a laptop**'));
  assert.ok(!b.split('\n').some((line) => line.startsWith('- Every')));
});

test('UX4: long episode drops oldest steps so URL stays under 7500 chars', () => {
  const T = loadSample();
  const steps: Step[] = Array.from({ length: 50 }, (_, i) => ({
    kind: 'click',
    t: i,
    target: { role: 'button', label: 'A'.repeat(100), name: null, testId: null },
  }));
  const longTicket: Ticket = {
    ...T,
    episode: { ...T.episode!, steps },
  };
  const u = issueUrl(longTicket, PAGE, 'ORG/REPO');
  const b = body(u);
  const lines = b.split('\n');
  assert.equal(u.length, 7407);
  const stepsIdx = lines.indexOf('**Steps (oldest first)**');
  assert.notEqual(stepsIdx, -1);
  assert.equal(lines[stepsIdx + 1], '(7 older steps omitted)');
  const stepLines = lines.filter((line) => /^\d+\. Clicked/.test(line));
  assert.equal(stepLines.length, 43);
  assert.equal(stepLines[0], `8. Clicked "${'A'.repeat(100)}" (button)`);
});

test('UX5: site null and unknown signature', () => {
  const T = loadSample();
  const modified: Ticket = {
    ...T,
    capsule: { ...T.capsule, site: null, signature: 'NO_SUCH_ID @ unknown' },
  };
  const u = issueUrl(modified, PAGE, 'ORG/REPO');
  assert.ok(u.startsWith('https://github.com/ORG/REPO/issues/new?title=BTM%3A%20NO_SUCH_ID%20%40%20unknown&body='));
  assert.ok(body(u).includes('**Where it failed:** unknown'));
});

test('UX6: custom repo applies to both issue URL and permalink', () => {
  const T = loadSample();
  const u = issueUrl(T, PAGE, 'acme/btm');
  assert.ok(u.startsWith('https://github.com/acme/btm/issues/new?'));
  assert.ok(body(u).includes('https://github.com/acme/btm/blob/3f9c2e1a7b4d5e6f8091a2b3c4d5e6f708192a3b/'));
});

test('UX7: body contains no stand-ins, tape, probes, canonical or [DROPPED]', () => {
  const T = loadSample();
  const b = body(issueUrl(T, PAGE, 'ORG/REPO'));
  for (const forbidden of ['ACCT#', 'dbTape', 'probes', 'canonical', '[DROPPED]']) {
    assert.ok(!b.includes(forbidden), `Expected body not to contain ${forbidden}`);
  }
});
