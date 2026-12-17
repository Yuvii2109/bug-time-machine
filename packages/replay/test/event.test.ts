import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { Capsule } from '@btm/shared';
import { eventFromCapsule, replayBlockOf } from '../src/index.ts';

function readS(): Capsule {
  const text = readFileSync(import.meta.dirname + '/../../../fixtures/capsules/hero.sample.json', 'utf8');
  return JSON.parse(text) as Capsule;
}

const oldAllowed = process.env.BTM_REPLAY_ALLOWED;
before(() => { process.env.BTM_REPLAY_ALLOWED = 'true'; });
after(() => {
  if (oldAllowed === undefined) delete process.env.BTM_REPLAY_ALLOWED;
  else process.env.BTM_REPLAY_ALLOWED = oldAllowed;
});

test('EV1', () => {
  const S = readS();
  assert.deepEqual(eventFromCapsule(S), {
    version: '2.0',
    routeKey: 'POST /api/app/signin',
    rawPath: '/api/app/signin',
    rawQueryString: '',
    headers: S.request.headers,
    pathParameters: {},
    body: '{"email":"Ashok.Bhadra@Example.com"}',
    isBase64Encoded: false,
    requestContext: { routeKey: S.request.routeKey, requestId: 'replay-00f067aa0ba902b7', timeEpoch: 1797517800000, http: { method: 'POST', path: '/api/app/signin' } },
  });
});

test('EV2', () => {
  const S = readS();
  assert.deepEqual(replayBlockOf(S), { v: 1, ref: S.ref, signature: S.signature, gitSha: S.gitSha, instant: S.instant, dbTape: S.dbTape, probes: S.probes, expectation: S.expectation });
});

test('EV3', () => {
  const S = readS();
  S.request.body = null;
  assert.equal('body' in eventFromCapsule(S), false);
});

test('EV4', () => {
  assert.equal('__btm' in eventFromCapsule(readS()), false);
});
