import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Episode, RequestStep, TraceId } from '@btm/shared';
import { installFetchWrapper, requestStepOf, routeTemplateOf, shouldNotify, shouldTrace } from '../src/fetch-wrapper.ts';
import type { FetchHost, WrapOptions } from '../src/fetch-wrapper.ts';

const TRACEPARENT_RE = /^00-[0-9a-f]{32}-[0-9a-f]{16}-01$/;

function readE(): Episode {
  return JSON.parse(readFileSync(fileURLToPath(new URL('../../../fixtures/episodes/hero.sample.json', import.meta.url)), 'utf8')) as Episode;
}

interface FakeCall { input: RequestInfo | URL; init: RequestInit | undefined }
interface Seen { step: RequestStep; traceId: TraceId; flagCode: string | null }

/** A host whose fetch records each call and resolves `reply`, or rejects when `reply` is an Error. */
function fakeHost(reply: Response | Error): { host: FetchHost; calls: FakeCall[] } {
  const calls: FakeCall[] = [];
  const host: FetchHost = {
    fetch: (input: RequestInfo | URL, init?: RequestInit) => {
      calls.push({ input, init });
      return reply instanceof Error ? Promise.reject(reply) : Promise.resolve(reply);
    },
  };
  return { host, calls };
}

/** A new clock that returns the given numbers in turn (the last one again once they run out). */
function nowSeq(...values: number[]): () => number {
  let i = 0;
  return () => {
    const value = values[Math.min(i, values.length - 1)] ?? 0;
    i += 1;
    return value;
  };
}

/** New options with their own clock and their own record of onRequest calls. */
function makeOptions(): WrapOptions & { seen: Seen[] } {
  const seen: Seen[] = [];
  return {
    pageOrigin: 'http://localhost:5173',
    endpoint: '/api/btm',
    now: nowSeq(6490, 6677),
    onRequest: (step, traceId, flagCode) => {
      seen.push({ step, traceId, flagCode });
    },
    seen,
  };
}

function headerOf(call: FakeCall | undefined, name: string): string | null {
  return new Headers(call?.init?.headers).get(name);
}

test('BR1', () => assert.equal(routeTemplateOf('/api/app/signin'), '/api/app/signin'));
test('BR2', () => assert.equal(routeTemplateOf('/api/btm/tickets/4bf92f3577b34da6a3ce929d0e0e4736'), '/api/btm/tickets/:param'));
test('BR3', () => assert.equal(routeTemplateOf('/api/app/guests/p_0123456789abcdef/pass'), '/api/app/guests/:param/pass'));
test('BR4', () => assert.equal(routeTemplateOf('/api/btm/tickets/4bf92f3577b34da6a3ce929d0e0e4736/analyze'), '/api/btm/tickets/:param/analyze'));

test('FW1', () => assert.equal(shouldTrace('/api/app/signin', 'http://localhost:5173', '/api/btm'), true));
test('FW2', () => assert.equal(shouldTrace('/api/btm/episodes', 'http://localhost:5173', '/api/btm'), false));
test('FW3', () => assert.equal(shouldTrace('https://example.com/api/app/signin', 'http://localhost:5173', '/api/btm'), false));
test('FW4', () => assert.equal(shouldTrace('http://localhost:5173/api/app/signin', 'http://localhost:5173', '/api/btm'), true));
test('FW5', () => assert.equal(shouldTrace('/src/main.tsx', 'http://localhost:5173', '/api/btm'), false));
test('FW6', () => assert.equal(shouldTrace('/apis/x', 'http://localhost:5173', '/api/btm'), false));

test('FW7', () => {
  const E = readE();
  assert.deepEqual(requestStepOf('post', '/api/app/signin', 404, 6490, 6677, '00f067aa0ba902b7', '4bf92f3577b34da6a3ce929d0e0e4736'), E.steps[5]);
});

test('FW8', () => {
  assert.equal(requestStepOf('post', '/api/app/signin', 404, 6490, 6677, '00f067aa0ba902b7', null).ref, null);
  assert.equal(requestStepOf('post', '/api/app/signin', 404, 6490, 6677, '00f067aa0ba902b7', 'not-a-ref').ref, null);
});

test('FW9', () => {
  const step = requestStepOf('post', '/api/app/signin', 404, 6490, 6677, '00f067aa0ba902b7', '4bf92f3577b34da6a3ce929d0e0e4736');
  assert.deepEqual(Object.keys(step), ['kind', 't', 'method', 'route', 'status', 'ms', 'spanId', 'ref']);
});

test('FW10', async () => {
  const reply = new Response('{}', { status: 404, headers: { 'x-btm-ref': '4bf92f3577b34da6a3ce929d0e0e4736' } });
  const { host, calls } = fakeHost(reply);
  const O = makeOptions();
  installFetchWrapper(host, O);
  const res = await host.fetch('/api/app/signin', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(res, reply);
  assert.equal(calls.length, 1);
  const traceparent = headerOf(calls[0], 'traceparent') ?? '';
  assert.match(traceparent, TRACEPARENT_RE);
  assert.equal(headerOf(calls[0], 'content-type'), 'application/json');
  const [, traceId, spanId] = traceparent.split('-');
  assert.deepEqual(O.seen, [{
    step: { kind: 'request', t: 6490, method: 'POST', route: '/api/app/signin', status: 404, ms: 187, spanId, ref: '4bf92f3577b34da6a3ce929d0e0e4736' },
    traceId,
    flagCode: null,
  }]);
});

test('FW11', async () => {
  const { host, calls } = fakeHost(new Response('{}', { status: 404, headers: { 'x-btm-ref': '4bf92f3577b34da6a3ce929d0e0e4736' } }));
  const O = makeOptions();
  installFetchWrapper(host, O);
  await host.fetch('/api/btm/tickets/4bf92f3577b34da6a3ce929d0e0e4736');
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(calls.length, 1);
  assert.equal(headerOf(calls[0], 'traceparent'), null);
  assert.deepEqual(O.seen, []);
});

test('FW12', async () => {
  const failure = new TypeError('Failed to fetch');
  const { host } = fakeHost(failure);
  const O = makeOptions();
  installFetchWrapper(host, O);
  await assert.rejects(host.fetch('/api/app/signin', { method: 'POST' }), (err: unknown) => err === failure);
  assert.equal(O.seen.length, 1);
  const step = O.seen[0]?.step;
  assert.deepEqual({ status: step?.status, ref: step?.ref, ms: step?.ms }, { status: 0, ref: null, ms: 187 });
});

test('FW13', async () => {
  const { host, calls } = fakeHost(new Response('{}', { status: 200 }));
  const O = makeOptions();
  installFetchWrapper(host, O);
  installFetchWrapper(host, O);
  await host.fetch('/api/app/signin', { method: 'POST' });
  assert.equal(O.seen.length, 1);
  assert.equal(calls.length, 1);
});

test('FW14', async () => {
  const { host, calls } = fakeHost(new Response('{}', { status: 200 }));
  const O = makeOptions();
  installFetchWrapper(host, O);
  const request = new Request('http://localhost:5173/api/app/signin', { method: 'POST' });
  await host.fetch(request);
  assert.equal(calls.length, 1);
  assert.equal(calls[0]?.input, request);
  assert.equal(calls[0]?.init, undefined);
  assert.deepEqual(O.seen, []);
});

test('TR4', () => assert.equal(shouldNotify(null, 0), true));
test('TR5', () => assert.equal(shouldNotify(1000, 10999), false));
test('TR6', () => assert.equal(shouldNotify(1000, 11000), true));

test('FW15 a header that native fetch rejects makes the wrapped fetch reject (never throw) and records a status 0 step', async () => {
  const { host, calls } = fakeHost(new Response('{}', { status: 200 }));
  const O = makeOptions();
  installFetchWrapper(host, O);
  let threwAtCall = false;
  let result: Promise<Response> | undefined;
  try {
    result = host.fetch('/api/app/signin', { method: 'POST', headers: { 'x-name': 'line\nbreak' } });
  } catch {
    threwAtCall = true;
  }
  assert.equal(threwAtCall, false);
  await assert.rejects(result ?? Promise.resolve(), TypeError);
  assert.equal(calls.length, 0);
  assert.equal(O.seen.length, 1);
  assert.deepEqual({ status: O.seen[0]?.step.status, ref: O.seen[0]?.step.ref }, { status: 0, ref: null });
});

test('FW16 init fields read through the prototype reach the original fetch', async () => {
  const { host, calls } = fakeHost(new Response('{}', { status: 200 }));
  installFetchWrapper(host, makeOptions());
  const init = Object.create({ method: 'POST', body: '{}' }) as RequestInit;
  await host.fetch('/api/app/signin', init);
  assert.equal(calls[0]?.init?.method, 'POST');
  assert.equal(calls[0]?.init?.body, '{}');
  assert.match(headerOf(calls[0], 'traceparent') ?? '', TRACEPARENT_RE);
});

test('FW17 a missing input is passed through to the original fetch, not thrown at the call', async () => {
  const { host, calls } = fakeHost(new Response('{}', { status: 200 }));
  const O = makeOptions();
  installFetchWrapper(host, O);
  let threwAtCall = false;
  try {
    await host.fetch(undefined as unknown as string);
  } catch {
    threwAtCall = true;
  }
  assert.equal(threwAtCall, false);
  assert.equal(calls.length, 1);
  assert.equal(calls[0]?.input, undefined);
  assert.deepEqual(O.seen, []);
});
