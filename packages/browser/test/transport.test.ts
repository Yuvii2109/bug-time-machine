import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Episode } from '@btm/shared';
import { canSend, discardTicket, postEpisode, postReport } from '../src/transport.ts';

interface FakeCall { input: RequestInfo | URL; init: RequestInit | undefined }
type FakeFetch = typeof fetch & { calls: FakeCall[] };

function readE(): Episode {
  return JSON.parse(readFileSync(fileURLToPath(new URL('../../../fixtures/episodes/hero.sample.json', import.meta.url)), 'utf8')) as Episode;
}

/** A fetchFn that records each call and resolves new Response(body, { status }). */
function fake(status: number, body: string): FakeFetch {
  const calls: FakeCall[] = [];
  const fn = (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    calls.push({ input, init });
    return Promise.resolve(new Response(body, { status }));
  };
  return Object.assign(fn, { calls });
}

/** A fetchFn that rejects like a network error. */
function rejecting(): typeof fetch {
  return () => Promise.reject(new TypeError('Failed to fetch'));
}

test('TR1', () => assert.equal(canSend(null, 5000), true));
test('TR2', () => assert.equal(canSend(1000, 60999), false));
test('TR3', () => assert.equal(canSend(1000, 61000), true));

test('TS1', async () => {
  const E = readE();
  const fetchFn = fake(201, '{"ok":true,"ticket":"4bf92f3577b34da6a3ce929d0e0e4736"}');
  assert.deepEqual(await postEpisode('/api/btm', E, fetchFn), { ok: true, ticket: '4bf92f3577b34da6a3ce929d0e0e4736' });
  assert.equal(fetchFn.calls.length, 1);
  const call = fetchFn.calls[0];
  assert.equal(call?.input, '/api/btm/episodes');
  assert.equal(call?.init?.method, 'POST');
  assert.equal(new Headers(call?.init?.headers).get('content-type'), 'text/plain;charset=UTF-8');
  assert.equal(call?.init?.keepalive, true);
  assert.equal(call?.init?.body, JSON.stringify(E));
});

test('TS2', async () => assert.deepEqual(
  await postEpisode('/api/btm', readE(), fake(404, '{"code":"NO_SUCH_TICKET","message":"No such ticket. It may have been deleted."}')),
  { ok: false, code: 'NO_SUCH_TICKET', message: 'No such ticket. It may have been deleted.' },
));
test('TS3', async () => assert.deepEqual(
  await postEpisode('/api/btm', readE(), fake(429, '{"message":"Too Many Requests"}')),
  { ok: false, code: 'RATE_LIMITED', message: 'Too many requests right now. Try again in a minute.' },
));
test('TS4', async () => assert.deepEqual(
  await postEpisode('/api/btm', readE(), fake(500, '{"message":"Something went wrong"}')),
  { ok: false, code: 'HTTP_500', message: 'Something went wrong. Try again.' },
));
test('TS5', async () => assert.deepEqual(
  await postEpisode('/api/btm', readE(), rejecting()),
  { ok: false, code: 'NETWORK', message: 'Could not reach the server. Try again.' },
));

test('TS6', async () => {
  const fetchFn = fake(200, '{"deleted":3}');
  assert.deepEqual(await discardTicket('/api/btm', '4bf92f3577b34da6a3ce929d0e0e4736', fetchFn), { deleted: 3 });
  assert.equal(fetchFn.calls.length, 1);
  assert.equal(fetchFn.calls[0]?.input, '/api/btm/tickets/4bf92f3577b34da6a3ce929d0e0e4736');
  assert.equal(fetchFn.calls[0]?.init?.method, 'DELETE');
});
test('TS7', async () => assert.equal(await discardTicket('/api/btm', '4bf92f3577b34da6a3ce929d0e0e4736', fake(400, '{"code":"BAD_ID","message":"That id is not valid"}')), null));
test('TS8', async () => assert.equal(await discardTicket('/api/btm', '4bf92f3577b34da6a3ce929d0e0e4736', rejecting()), null));

const HERO = '4bf92f3577b34da6a3ce929d0e0e4736';

test('RE1', async () => {
  const fetchFn = fake(201, '{"ref":"4bf92f3577b34da6a3ce929d0e0e4736"}');
  assert.deepEqual(await postReport('/api/btm', HERO, fetchFn), { ref: HERO });
  assert.equal(fetchFn.calls.length, 1);
  const call = fetchFn.calls[0];
  assert.equal(call?.input, '/api/btm/reports');
  assert.equal(call?.init?.method, 'POST');
  assert.equal(new Headers(call?.init?.headers).get('content-type'), 'application/json');
  assert.equal(call?.init?.body, '{"traceId":"4bf92f3577b34da6a3ce929d0e0e4736"}');
});

test('RE2', async () => {
  assert.equal(
    await postReport('/api/btm', HERO, fake(404, '{"code":"NOT_REPORTABLE","message":"Nothing to report for this page yet"}')),
    null,
  );
  assert.equal(await postReport('/api/btm', HERO, fake(201, '{"ref":"XYZ"}')), null);
});

test('RE3', async () => {
  assert.equal(await postReport('/api/btm', HERO, rejecting()), null);
});
