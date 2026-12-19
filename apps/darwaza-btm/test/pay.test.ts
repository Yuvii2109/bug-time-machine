import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PAY_ID_RE } from '@btm/shared';
import type { HttpApiEvent, JsonValue, ReplayBlock, ReplayOutcome } from '@btm/shared';
import { runReplay } from '@btm/replay';
import { app, btmOptions } from '../src/handler.ts';

function E(body: JsonValue): HttpApiEvent {
  return {
    version: '2.0',
    routeKey: 'POST /api/app/dues/pay',
    rawPath: '/api/app/dues/pay',
    rawQueryString: '',
    headers: { 'content-type': 'application/json', 'x-darwaza-user': 'u_7c1e4a9b2d5f8036' },
    isBase64Encoded: false,
    requestContext: {
      routeKey: 'POST /api/app/dues/pay',
      requestId: 'test-request-1',
      timeEpoch: 1797517800000,
      http: { method: 'POST', path: '/api/app/dues/pay' },
    },
    body: JSON.stringify(body),
  };
}

const B: ReplayBlock = {
  v: 1,
  ref: '4bf92f3577b34da6a3ce929d0e0e4736',
  signature: 'TEST @ unknown',
  gitSha: 'unknown',
  instant: { timeEpoch: 1797517800000, tz: ':UTC' },
  dbTape: [],
  probes: [],
  expectation: null,
};

async function replay(event: HttpApiEvent): Promise<ReplayOutcome> {
  const old = process.env.BTM_REPLAY_ALLOWED;
  process.env.BTM_REPLAY_ALLOWED = 'true';
  try {
    return await runReplay({ app, btmOptions }, event, B);
  } finally {
    if (old === undefined) delete process.env.BTM_REPLAY_ALLOWED;
    else process.env.BTM_REPLAY_ALLOWED = old;
  }
}

test('DU1', async () => {
  const r = await replay(E({ head: 'corpus', amount: '100000' }));
  assert.ok(r.kind === 'pass' || r.kind === 'failure');
  assert.equal(r.kind, 'pass');
  assert.equal(r.statusCode, 201);
  const body = JSON.parse(r.response.body) as { payId: string; head: string; amountPaise: number; createdAt: string };
  assert.equal(body.head, 'corpus');
  assert.equal(body.amountPaise, 10000000);
  assert.equal(body.createdAt, '2026-12-17T14:30:00.000Z');
  assert.match(body.payId, PAY_ID_RE);
});

test('DU2', async () => {
  const r = await replay(E({ head: 'corpus', amount: '1,00,000' }));
  assert.ok(r.kind === 'pass' || r.kind === 'failure');
  assert.equal(r.kind, 'failure');
  assert.equal(r.kind === 'failure' ? r.signature : null, 'EXPECTATION_FAILED/stored-amount-equals-screen @ unknown');
  assert.equal(r.statusCode, 201);
  const body = JSON.parse(r.response.body) as { payId: string; head: string; amountPaise: number; createdAt: string };
  assert.equal(body.amountPaise, 100);
});

test('DU3', async () => {
  const event = E({ head: 'corpus', amount: '100000' });
  delete event.headers['x-darwaza-user'];
  const r = await replay(event);
  assert.ok(r.kind === 'pass' || r.kind === 'failure');
  assert.equal(r.statusCode, 401);
  const body = JSON.parse(r.response.body) as { code: string };
  assert.equal(body.code, 'NO_SESSION');
});

test('DU4', async () => {
  const r = await replay(E({ head: 'rent', amount: '100' }));
  assert.ok(r.kind === 'pass' || r.kind === 'failure');
  assert.equal(r.statusCode, 400);
  const body = JSON.parse(r.response.body) as { code: string };
  assert.equal(body.code, 'BAD_HEAD');
});

test('DU5', async () => {
  const r = await replay(E({ head: 'corpus', amount: '₹1,00,000' }));
  assert.ok(r.kind === 'pass' || r.kind === 'failure');
  assert.equal(r.statusCode, 400);
  const body = JSON.parse(r.response.body) as { code: string };
  assert.equal(body.code, 'BAD_AMOUNT');
});

test('DU6', async () => {
  const r = await replay(E({ head: 'corpus', amount: '0' }));
  assert.ok(r.kind === 'pass' || r.kind === 'failure');
  assert.equal(r.statusCode, 400);
  const body = JSON.parse(r.response.body) as { code: string };
  assert.equal(body.code, 'BAD_AMOUNT');
});

test('DU7', async () => {
  const r = await replay(E({ head: 'corpus', amount: '1'.repeat(21) }));
  assert.ok(r.kind === 'pass' || r.kind === 'failure');
  assert.equal(r.statusCode, 400);
  const body = JSON.parse(r.response.body) as { code: string };
  assert.equal(body.code, 'BAD_AMOUNT');
});
