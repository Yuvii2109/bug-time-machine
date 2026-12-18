import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { capItemOf } from '@btm/node';
import type { Capsule, HttpApiEvent } from '@btm/shared';
import { postReport, reportPlan } from '../src/routes/reports.ts';

const NOW = 1797518000000;
const REF = '4bf92f3577b34da6a3ce929d0e0e4736';

/** S: the parsed 8.1 sample, read only by the tests that need it. */
function S(): Capsule {
  return JSON.parse(readFileSync(new URL('../../../fixtures/capsules/hero.sample.json', import.meta.url), 'utf8')) as Capsule;
}

/** P: S as the CW2 pending capsule. */
function P(): Capsule {
  return { ...S(), status: 'pending', hiddenAfter: 1797518700, expiresAt: 1797604200 };
}

function REQ(body: string): HttpApiEvent {
  return {
    version: '2.0',
    routeKey: 'POST /api/btm/reports',
    rawPath: '/api/btm/reports',
    rawQueryString: '',
    headers: { 'content-type': 'application/json' },
    body,
    isBase64Encoded: false,
    requestContext: { routeKey: 'POST /api/btm/reports', requestId: 'test-1', timeEpoch: 1797518000000, http: { method: 'POST', path: '/api/btm/reports' } },
  };
}

/** A structural AppError check: never instanceof (the error may come from another copy of @btm/shared). */
function appError(code: string, status: number): (err: unknown) => boolean {
  return (err) => {
    assert.ok(typeof err === 'object' && err !== null);
    assert.equal('name' in err ? err.name : undefined, 'AppError');
    assert.equal('code' in err ? err.code : undefined, code);
    assert.equal('status' in err ? err.status : undefined, status);
    return true;
  };
}

test('RP1 the newest visible pending capsule is reported: re-put as reported without hiddenAfter, plus a REPORT item', () => {
  const plan = reportPlan([capItemOf(P())], NOW);
  if (plan.kind !== 'report') assert.fail(`expected a report plan, got ${plan.kind}`);
  assert.equal(plan.ref, REF);
  assert.deepEqual(plan.capItem, capItemOf({ ...P(), status: 'reported', hiddenAfter: null, expiresAt: 1798122800 }));
  assert.equal(plan.capItem.status, 'reported');
  assert.equal(Object.hasOwn(plan.capItem, 'hiddenAfter'), false);
  assert.equal(plan.capItem.expiresAt, 1798122800);
  assert.equal(plan.capItem.bytes, 2877);
  assert.deepEqual(plan.reportItem, { pk: `TRACE#${REF}`, sk: 'REPORT', type: 'REPORT', createdAt: '2026-12-17T14:33:20.000Z', expiresAt: 1798122800 });
});

test('RP2 a pending capsule at its hiddenAfter second is not reportable', () => {
  assert.deepEqual(reportPlan([capItemOf(P())], 1797518700000), { kind: 'not-reportable' });
});

test('RP3 a saved capsule is not reportable', () => {
  assert.deepEqual(reportPlan([capItemOf(S())], NOW), { kind: 'not-reportable' });
});

test('RP4 an already reported capsule is already-reported', () => {
  assert.deepEqual(reportPlan([capItemOf({ ...P(), status: 'reported', hiddenAfter: null, expiresAt: 1798122800 })], NOW), { kind: 'already-reported', ref: REF });
});

test('RP5 no items is not reportable', () => {
  assert.deepEqual(reportPlan([], NOW), { kind: 'not-reportable' });
});

test('RP6 the newest capsule by createdAt is the one reported', () => {
  const plan = reportPlan([capItemOf(P()), capItemOf({ ...P(), spanId: '1111111111111111', createdAt: '2026-12-17T14:30:05.000Z' })], NOW);
  assert.equal(plan.kind, 'report');
  assert.equal(plan.kind === 'report' ? plan.capItem.sk : undefined, 'CAP#1111111111111111');
});

test('RP7 a traceId that is not a trace id rejects BAD_ID 400', async () => {
  await assert.rejects(postReport(REQ('{"traceId":"xyz"}'), NOW), appError('BAD_ID', 400));
});

test('RP8 a body of 257 bytes rejects TOO_LARGE 413', async () => {
  const body = `{"traceId":"${'a'.repeat(243)}"}`;
  assert.equal(body.length, 257);
  await assert.rejects(postReport(REQ(body), NOW), appError('TOO_LARGE', 413));
});

test('RP9 a body that is not JSON rejects BAD_JSON 400', async () => {
  await assert.rejects(postReport(REQ('{bad'), NOW), appError('BAD_JSON', 400));
});

test('RP10 a capsule whose json does not parse is not reportable', () => {
  assert.deepEqual(reportPlan([{ ...capItemOf(P()), json: '{bad' }], NOW), { kind: 'not-reportable' });
});
