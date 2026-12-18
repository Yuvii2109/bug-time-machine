import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import type { HttpResult } from '@btm/shared';
import { classify, runVariant } from '../src/index.ts';
import { heroTarget, heroTestCapsule } from './fixtures/hero-handler.ts';

const T = heroTarget;
const C = heroTestCapsule();
const R: HttpResult = { statusCode: 404, body: '{}' };

let previousReplayAllowed: string | undefined;

before(() => {
  previousReplayAllowed = process.env.BTM_REPLAY_ALLOWED;
  process.env.BTM_REPLAY_ALLOWED = 'true';
});

after(() => {
  if (previousReplayAllowed === undefined) {
    delete process.env.BTM_REPLAY_ALLOWED;
  } else {
    process.env.BTM_REPLAY_ALLOWED = previousReplayAllowed;
  }
});

test('OC1', () => {
  assert.equal(
    classify({ kind: 'failure', signature: 'NO_SUCH_ID @ unknown', statusCode: 404, response: R, assumptions: [], ms: 1 }, 'NO_SUCH_ID @ unknown'),
    'same-failure',
  );
});

test('OC2', () => {
  assert.equal(
    classify({ kind: 'failure', signature: 'BAD_EMAIL @ unknown', statusCode: 404, response: R, assumptions: [], ms: 1 }, 'NO_SUCH_ID @ unknown'),
    'different-failure',
  );
});

test('OC3', () => {
  assert.equal(
    classify({ kind: 'pass', statusCode: 200, response: R, assumptions: [], ms: 1 }, 'NO_SUCH_ID @ unknown'),
    'pass',
  );
});

test('OC4', () => {
  assert.equal(classify({ kind: 'unknown-key', table: 'AppTable', key: 'ACCT#…', ms: 1 }, 'NO_SUCH_ID @ unknown'), 'inconclusive');
});

test('OC5', () => {
  assert.equal(classify({ kind: 'unsupported', op: 'Query', ms: 1 }, 'NO_SUCH_ID @ unknown'), 'inconclusive');
});

test('OC6', async () => {
  const outcome = await runVariant(T, C);
  assert.equal(outcome.kind, 'failure');
  if (outcome.kind !== 'failure') return;
  assert.equal(outcome.signature, C.signature);
  assert.equal(outcome.statusCode, 404);
});
