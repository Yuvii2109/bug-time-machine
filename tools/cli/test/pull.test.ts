import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { eventFromCapsule, replayBlockOf } from '@btm/replay';
import type { Ticket } from '@btm/shared';
import { pull } from '../src/pull.ts';

const HERO = '4bf92f3577b34da6a3ce929d0e0e4736';
const URL1 = `https://api.example.com/api/btm/tickets/${HERO}`;

function loadHeroTicket(): Ticket {
  return JSON.parse(
    readFileSync(fileURLToPath(new URL('../../../fixtures/tickets/hero.sample.json', import.meta.url)), 'utf8'),
  ) as Ticket;
}

function fake(status: number, body: string): typeof fetch & { calls: string[] } {
  const calls: string[] = [];
  const fn = (input: Parameters<typeof fetch>[0]): Promise<Response> => {
    calls.push(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url);
    return Promise.resolve(new Response(body, { status }));
  };
  return Object.assign(fn, { calls });
}

test('PU1', async (t) => {
  const T = loadHeroTicket();
  const tmp = mkdtempSync(join(tmpdir(), 'btm-cli-'));
  try {
    const logs: string[] = [];
    t.mock.method(console, 'log', (...args: unknown[]) => {
      logs.push(args.map(String).join(' '));
    });
    const fetchFn = fake(200, JSON.stringify(T));
    const code = await pull(HERO, 'https://api.example.com', tmp, fetchFn);
    assert.equal(code, 0);
    assert.deepEqual(fetchFn.calls, [URL1]);
    assert.deepEqual(logs, [
      'Pulled 4bf92f3577b34da6a3ce929d0e0e4736 (POST /api/app/signin, 404 NO_SUCH_ID)',
      'Wrote events/4bf92f3577b34da6a3ce929d0e0e4736.json: 1 DB call, 1 probe, instant 2026-12-17T14:30:00.000Z, TZ :UTC',
      'Replay in plain Node:   npm run btm -- replay 4bf92f3577b34da6a3ce929d0e0e4736',
      'Replay in Lambda (Mac): sam build --build-in-source && sam local invoke AppFn -e events/4bf92f3577b34da6a3ce929d0e0e4736.json --env-vars replay.env.json',
    ]);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test('PU2', async (t) => {
  const T = loadHeroTicket();
  const S = T.capsule;
  const tmp = mkdtempSync(join(tmpdir(), 'btm-cli-'));
  try {
    t.mock.method(console, 'log', () => undefined);
    await pull(HERO, 'https://api.example.com', tmp, fake(200, JSON.stringify(T)));
    const text = readFileSync(join(tmp, 'events', `${HERO}.json`), 'utf8');
    assert.equal(text.endsWith('}\n'), true);
    assert.deepEqual(JSON.parse(text), { ...eventFromCapsule(S), __btm: replayBlockOf(S) });
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test('PU3', async (t) => {
  const tmp = mkdtempSync(join(tmpdir(), 'btm-cli-'));
  try {
    const errs: string[] = [];
    t.mock.method(console, 'error', (...args: unknown[]) => {
      errs.push(args.map(String).join(' '));
    });
    const code = await pull(
      HERO,
      'https://api.example.com',
      tmp,
      fake(404, '{"code":"NO_SUCH_TICKET","message":"No such ticket. It may have been deleted."}'),
    );
    assert.equal(code, 3);
    assert.deepEqual(errs, [`pull: GET ${URL1} returned 404 NO_SUCH_TICKET`]);
    assert.equal(existsSync(join(tmp, 'events')), false);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test('PU4', async (t) => {
  const tmp = mkdtempSync(join(tmpdir(), 'btm-cli-'));
  try {
    const errs: string[] = [];
    t.mock.method(console, 'error', (...args: unknown[]) => {
      errs.push(args.map(String).join(' '));
    });
    const rejecting: typeof fetch = () => Promise.reject(new TypeError('fetch failed'));
    const code = await pull(HERO, 'https://api.example.com', tmp, rejecting);
    assert.equal(code, 3);
    assert.deepEqual(errs, [`pull: could not reach ${URL1} (TypeError)`]);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test('PU5', async (t) => {
  const tmp = mkdtempSync(join(tmpdir(), 'btm-cli-'));
  try {
    const errs: string[] = [];
    t.mock.method(console, 'error', (...args: unknown[]) => {
      errs.push(args.map(String).join(' '));
    });
    const c1 = await pull(HERO, 'https://api.example.com', tmp, fake(502, '{"message":"Internal Server Error"}'));
    const c2 = await pull(HERO, 'https://api.example.com', tmp, fake(200, 'oops'));
    assert.equal(c1, 3);
    assert.equal(c2, 3);
    assert.deepEqual(errs, [
      `pull: GET ${URL1} returned 502 HTTP_502`,
      `pull: GET ${URL1} returned 200 BAD_TICKET`,
    ]);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test('PU6', async (t) => {
  const T = loadHeroTicket();
  const probe = T.capsule.probes[0];
  assert.ok(probe !== undefined);
  const modified: Ticket = {
    ...T,
    capsule: {
      ...T.capsule,
      dbTape: [],
      probes: [probe, probe],
      response: { statusCode: 500, code: null },
    },
  };
  const tmp = mkdtempSync(join(tmpdir(), 'btm-cli-'));
  try {
    const logs: string[] = [];
    t.mock.method(console, 'log', (...args: unknown[]) => {
      logs.push(args.map(String).join(' '));
    });
    const code = await pull(HERO, 'https://api.example.com', tmp, fake(200, JSON.stringify(modified)));
    assert.equal(code, 0);
    assert.equal(logs[0], 'Pulled 4bf92f3577b34da6a3ce929d0e0e4736 (POST /api/app/signin, 500)');
    assert.equal(
      logs[1],
      'Wrote events/4bf92f3577b34da6a3ce929d0e0e4736.json: 0 DB calls, 2 probes, instant 2026-12-17T14:30:00.000Z, TZ :UTC',
    );
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test('a connection that drops while the body is read exits 3 like a failed fetch', async (t) => {
  const tmp = mkdtempSync(join(tmpdir(), 'btm-cli-'));
  try {
    const errs: string[] = [];
    t.mock.method(console, 'error', (...args: unknown[]) => {
      errs.push(args.map(String).join(' '));
    });
    const dropping: typeof fetch = () => Promise.resolve(new Response(new ReadableStream({
      start(controller) {
        controller.error(new TypeError('terminated'));
      },
    }), { status: 200 }));
    const code = await pull(HERO, 'https://api.example.com', tmp, dropping);
    assert.equal(code, 3);
    assert.deepEqual(errs, [`pull: could not reach ${URL1} (TypeError)`]);
    assert.equal(existsSync(join(tmp, 'events')), false);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test('PU7', async (t) => {
  const T = loadHeroTicket();
  const tmp = mkdtempSync(join(tmpdir(), 'btm-cli-'));
  try {
    t.mock.method(console, 'log', () => undefined);
    await pull(HERO, 'https://api.example.com', tmp, fake(200, JSON.stringify(T)));
    const saved = JSON.parse(readFileSync(join(tmp, '.btm', `${HERO}.ticket.json`), 'utf8')) as Ticket;
    assert.deepEqual(saved, T);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});
