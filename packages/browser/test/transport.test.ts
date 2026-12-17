import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Episode } from '@btm/shared';
import { canSend, discardTicket, postEpisode } from '../src/transport.ts';

interface FakeCall { input: RequestInfo | URL; init: RequestInit | undefined }

function loadHeroEpisode(): Episode {
  return JSON.parse(
    readFileSync(fileURLToPath(new URL('../../../fixtures/episodes/hero.sample.json', import.meta.url)), 'utf8'),
  ) as Episode;
}

function fake(status: number, body: string): { fetchFn: typeof fetch; calls: FakeCall[] } {
  const calls: FakeCall[] = [];
  const fetchFn: typeof fetch = (input: RequestInfo | URL, init?: RequestInit) => {
    calls.push({ input, init });
    return Promise.resolve(new Response(body, { status }));
  };
  return { fetchFn, calls };
}

function rejecting(): typeof fetch {
  return () => Promise.reject(new TypeError('Failed to fetch'));
}

test('TR1', () => {
  assert.equal(canSend(null, 5000), true);
});

test('TR2', () => {
  assert.equal(canSend(1000, 60999), false);
});

test('TR3', () => {
  assert.equal(canSend(1000, 61000), true);
});

test('TS1', async () => {
  const E = loadHeroEpisode();
  const { fetchFn, calls } = fake(201, '{"ok":true,"ticket":"4bf92f3577b34da6a3ce929d0e0e4736"}');
  const res = await postEpisode('/api/btm', E, fetchFn);
  assert.deepEqual(res, { ok: true, ticket: '4bf92f3577b34da6a3ce929d0e0e4736' });
  assert.equal(calls.length, 1);
  assert.equal(calls[0]?.input, '/api/btm/episodes');
  assert.equal(calls[0]?.init?.method, 'POST');
  assert.equal(new Headers(calls[0]?.init?.headers).get('content-type'), 'text/plain;charset=UTF-8');
  assert.equal(calls[0]?.init?.keepalive, true);
  assert.equal(calls[0]?.init?.body, JSON.stringify(E));
});

test('TS2', async () => {
  const E = loadHeroEpisode();
  const { fetchFn } = fake(404, '{"code":"NO_SUCH_TICKET","message":"No such ticket. It may have been deleted."}');
  const res = await postEpisode('/api/btm', E, fetchFn);
  assert.deepEqual(res, {
    ok: false,
    code: 'NO_SUCH_TICKET',
    message: 'No such ticket. It may have been deleted.',
  });
});

test('TS3', async () => {
  const E = loadHeroEpisode();
  const { fetchFn } = fake(429, '{"message":"Too Many Requests"}');
  const res = await postEpisode('/api/btm', E, fetchFn);
  assert.deepEqual(res, {
    ok: false,
    code: 'RATE_LIMITED',
    message: 'Too many requests right now. Try again in a minute.',
  });
});

test('TS4', async () => {
  const E = loadHeroEpisode();
  const { fetchFn } = fake(500, '{"message":"Something went wrong"}');
  const res = await postEpisode('/api/btm', E, fetchFn);
  assert.deepEqual(res, {
    ok: false,
    code: 'HTTP_500',
    message: 'Something went wrong. Try again.',
  });
});

test('TS5', async () => {
  const E = loadHeroEpisode();
  const res = await postEpisode('/api/btm', E, rejecting());
  assert.deepEqual(res, {
    ok: false,
    code: 'NETWORK',
    message: 'Could not reach the server. Try again.',
  });
});

test('TS6', async () => {
  const { fetchFn, calls } = fake(200, '{"deleted":3}');
  const res = await discardTicket('/api/btm', '4bf92f3577b34da6a3ce929d0e0e4736', fetchFn);
  assert.deepEqual(res, { deleted: 3 });
  assert.equal(calls.length, 1);
  assert.equal(calls[0]?.input, '/api/btm/tickets/4bf92f3577b34da6a3ce929d0e0e4736');
  assert.equal(calls[0]?.init?.method, 'DELETE');
});

test('TS7', async () => {
  const { fetchFn } = fake(400, '{"code":"BAD_ID","message":"That id is not valid"}');
  const res = await discardTicket('/api/btm', '4bf92f3577b34da6a3ce929d0e0e4736', fetchFn);
  assert.equal(res, null);
});

test('TS8', async () => {
  const res = await discardTicket('/api/btm', '4bf92f3577b34da6a3ce929d0e0e4736', rejecting());
  assert.equal(res, null);
});
