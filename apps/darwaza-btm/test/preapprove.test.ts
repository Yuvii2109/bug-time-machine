import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PASS_ID_RE } from '@btm/shared';
import type { HttpApiEvent, JsonValue, ReplayBlock, ReplayOutcome } from '@btm/shared';
import { runReplay } from '@btm/replay';
import { app, btmOptions } from '../src/handler.ts';

function E(body: JsonValue, t: number): HttpApiEvent {
  return {
    version: '2.0',
    routeKey: 'POST /api/app/guests/preapprove',
    rawPath: '/api/app/guests/preapprove',
    rawQueryString: '',
    headers: { 'content-type': 'application/json', 'x-darwaza-user': 'u_7c1e4a9b2d5f8036' },
    isBase64Encoded: false,
    requestContext: {
      routeKey: 'POST /api/app/guests/preapprove',
      requestId: 'test-request-1',
      timeEpoch: t,
      http: { method: 'POST', path: '/api/app/guests/preapprove' },
    },
    body: JSON.stringify(body),
  };
}

function B(t: number): ReplayBlock {
  return {
    v: 1,
    ref: '4bf92f3577b34da6a3ce929d0e0e4736',
    signature: 'TEST @ unknown',
    gitSha: 'unknown',
    instant: { timeEpoch: t, tz: ':UTC' },
    dbTape: [],
    probes: [],
    expectation: null,
  };
}

const G = { guestName: 'Kiran Rao', phone: '+91 98765 43210', when: 'tomorrow' };

/** The default instant of the card: 2026-12-17T14:30:00.000Z (20:00 IST, Dec 17). */
const T = 1797517800000;

async function replay(event: HttpApiEvent, t: number): Promise<ReplayOutcome> {
  const old = process.env.BTM_REPLAY_ALLOWED;
  process.env.BTM_REPLAY_ALLOWED = 'true';
  try {
    return await runReplay({ app, btmOptions }, event, B(t));
  } finally {
    if (old === undefined) delete process.env.BTM_REPLAY_ALLOWED;
    else process.env.BTM_REPLAY_ALLOWED = old;
  }
}

test('PG1', async () => {
  const r = await replay(E(G, T), T);
  assert.ok(r.kind === 'pass' || r.kind === 'failure');
  assert.equal(r.kind, 'pass');
  assert.equal(r.statusCode, 201);
  const body = JSON.parse(r.response.body) as { passId: string; guestName: string; when: string; validOn: string };
  assert.equal(body.validOn, '2026-12-18');
  assert.equal(body.guestName, 'Kiran Rao');
  assert.match(body.passId, PASS_ID_RE);
});

test('PG2', async () => {
  const r = await replay(E(G, 1797534600000), 1797534600000);
  assert.ok(r.kind === 'pass' || r.kind === 'failure');
  assert.equal(r.kind, 'failure');
  assert.equal(r.kind === 'failure' ? r.signature : null, 'EXPECTATION_FAILED/valid-on-matches-society-date @ unknown');
  assert.equal(r.statusCode, 201);
  const body = JSON.parse(r.response.body) as { passId: string; guestName: string; when: string; validOn: string };
  assert.equal(body.validOn, '2026-12-18');
});

test('PG3', async () => {
  const r = await replay(E({ ...G, phone: '98765 43210' }, T), T);
  assert.ok(r.kind === 'pass' || r.kind === 'failure');
  assert.equal(r.statusCode, 400);
  const body = JSON.parse(r.response.body) as { code: string };
  assert.equal(body.code, 'BAD_PHONE');
});

test('PG4', async () => {
  const r = await replay(E({ ...G, when: 'later' }, T), T);
  assert.ok(r.kind === 'pass' || r.kind === 'failure');
  assert.equal(r.statusCode, 400);
  const body = JSON.parse(r.response.body) as { code: string };
  assert.equal(body.code, 'BAD_WHEN');
});

test('PG5', async () => {
  const r = await replay(E({ ...G, guestName: '   ' }, T), T);
  assert.ok(r.kind === 'pass' || r.kind === 'failure');
  assert.equal(r.statusCode, 400);
  const body = JSON.parse(r.response.body) as { code: string };
  assert.equal(body.code, 'BAD_NAME');
});

test('PG6', async () => {
  const event = E(G, T);
  delete event.headers['x-darwaza-user'];
  const r = await replay(event, T);
  assert.ok(r.kind === 'pass' || r.kind === 'failure');
  assert.equal(r.statusCode, 401);
  const body = JSON.parse(r.response.body) as { code: string };
  assert.equal(body.code, 'NO_SESSION');
});
