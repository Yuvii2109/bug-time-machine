import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Episode, RequestStep, TraceId } from '@btm/shared';
import {
  installFetchWrapper,
  requestStepOf,
  routeTemplateOf,
  shouldNotify,
  shouldTrace,
} from '../src/fetch-wrapper.ts';
import type { FetchHost, WrapOptions } from '../src/fetch-wrapper.ts';

interface RecordedCall { input: RequestInfo | URL; init: RequestInit | undefined }
interface RecordedRequest { step: RequestStep; traceId: TraceId; flagCode: string | null }

function fakeHost(reply: Response | Error): { host: FetchHost; calls: RecordedCall[] } {
  const calls: RecordedCall[] = [];
  const host: FetchHost = {
    fetch: (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
      calls.push({ input, init });
      if (reply instanceof Error) return Promise.reject(reply);
      return Promise.resolve(reply);
    },
  };
  return { host, calls };
}

function nowSeq(...values: number[]): () => number {
  let i = 0;
  return () => {
    const val = values[i] ?? values[values.length - 1] ?? 0;
    i += 1;
    return val;
  };
}

function makeOptions(): { options: WrapOptions; recorded: RecordedRequest[] } {
  const recorded: RecordedRequest[] = [];
  const options: WrapOptions = {
    pageOrigin: 'http://localhost:5173',
    endpoint: '/api/btm',
    now: nowSeq(6490, 6677),
    onRequest: (step, traceId, flagCode) => {
      recorded.push({ step, traceId, flagCode });
    },
  };
  return { options, recorded };
}

test('BR1', () => {
  assert.equal(routeTemplateOf('/api/app/signin'), '/api/app/signin');
});

test('BR2', () => {
  assert.equal(routeTemplateOf('/api/btm/tickets/4bf92f3577b34da6a3ce929d0e0e4736'), '/api/btm/tickets/:param');
});

test('BR3', () => {
  assert.equal(routeTemplateOf('/api/app/guests/p_0123456789abcdef/pass'), '/api/app/guests/:param/pass');
});

test('BR4', () => {
  assert.equal(
    routeTemplateOf('/api/btm/tickets/4bf92f3577b34da6a3ce929d0e0e4736/analyze'),
    '/api/btm/tickets/:param/analyze',
  );
});

test('FW1', () => {
  assert.equal(shouldTrace('/api/app/signin', 'http://localhost:5173', '/api/btm'), true);
});

test('FW2', () => {
  assert.equal(shouldTrace('/api/btm/episodes', 'http://localhost:5173', '/api/btm'), false);
});

test('FW3', () => {
  assert.equal(shouldTrace('https://example.com/api/app/signin', 'http://localhost:5173', '/api/btm'), false);
});

test('FW4', () => {
  assert.equal(shouldTrace('http://localhost:5173/api/app/signin', 'http://localhost:5173', '/api/btm'), true);
});

test('FW5', () => {
  assert.equal(shouldTrace('/src/main.tsx', 'http://localhost:5173', '/api/btm'), false);
});

test('FW6', () => {
  assert.equal(shouldTrace('/apis/x', 'http://localhost:5173', '/api/btm'), false);
});

test('FW7', () => {
  const E = JSON.parse(
    readFileSync(fileURLToPath(new URL('../../../fixtures/episodes/hero.sample.json', import.meta.url)), 'utf8'),
  ) as Episode;
  assert.deepEqual(
    requestStepOf('post', '/api/app/signin', 404, 6490, 6677, '00f067aa0ba902b7', '4bf92f3577b34da6a3ce929d0e0e4736'),
    E.steps[5],
  );
});

test('FW8', () => {
  const s1 = requestStepOf('post', '/api/app/signin', 404, 6490, 6677, '00f067aa0ba902b7', null);
  assert.equal(s1.ref, null);
  const s2 = requestStepOf('post', '/api/app/signin', 404, 6490, 6677, '00f067aa0ba902b7', 'not-a-ref');
  assert.equal(s2.ref, null);
});

test('FW9', () => {
  const step = requestStepOf(
    'post',
    '/api/app/signin',
    404,
    6490,
    6677,
    '00f067aa0ba902b7',
    '4bf92f3577b34da6a3ce929d0e0e4736',
  );
  assert.deepEqual(Object.keys(step), ['kind', 't', 'method', 'route', 'status', 'ms', 'spanId', 'ref']);
});

test('FW10', async () => {
  const reply = new Response('{}', {
    status: 404,
    headers: { 'x-btm-ref': '4bf92f3577b34da6a3ce929d0e0e4736' },
  });
  const { host, calls } = fakeHost(reply);
  const { options, recorded } = makeOptions();
  installFetchWrapper(host, options);

  const res = await host.fetch('/api/app/signin', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: '{}',
  });
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(res, reply);
  assert.equal(calls.length, 1);

  const sentHeaders = new Headers(calls[0]?.init?.headers);
  const tp = sentHeaders.get('traceparent') ?? '';
  assert.match(tp, /^00-[0-9a-f]{32}-[0-9a-f]{16}-01$/);
  assert.equal(sentHeaders.get('content-type'), 'application/json');

  const [, traceId = '', spanId = ''] = tp.split('-');
  assert.equal(recorded.length, 1);
  assert.deepEqual(recorded[0]?.step, {
    kind: 'request',
    t: 6490,
    method: 'POST',
    route: '/api/app/signin',
    status: 404,
    ms: 187,
    spanId,
    ref: '4bf92f3577b34da6a3ce929d0e0e4736',
  });
  assert.equal(recorded[0]?.traceId, traceId);
  assert.equal(recorded[0]?.flagCode, null);
});

test('FW11', async () => {
  const reply = new Response('{}', {
    status: 404,
    headers: { 'x-btm-ref': '4bf92f3577b34da6a3ce929d0e0e4736' },
  });
  const { host, calls } = fakeHost(reply);
  const { options, recorded } = makeOptions();
  installFetchWrapper(host, options);

  await host.fetch('/api/btm/tickets/4bf92f3577b34da6a3ce929d0e0e4736');
  assert.equal(calls.length, 1);
  assert.equal(new Headers(calls[0]?.init?.headers).get('traceparent'), null);
  assert.equal(recorded.length, 0);
});

test('FW12', async () => {
  const err = new TypeError('Failed to fetch');
  const { host } = fakeHost(err);
  const { options, recorded } = makeOptions();
  installFetchWrapper(host, options);

  await assert.rejects(() => host.fetch('/api/app/signin', { method: 'POST' }), (thrown) => thrown === err);
  assert.equal(recorded.length, 1);
  assert.equal(recorded[0]?.step.status, 0);
  assert.equal(recorded[0]?.step.ref, null);
  assert.equal(recorded[0]?.step.ms, 187);
});

test('FW13', async () => {
  const { host, calls } = fakeHost(new Response('{}', { status: 200 }));
  const { options, recorded } = makeOptions();
  installFetchWrapper(host, options);
  installFetchWrapper(host, options);

  await host.fetch('/api/app/signin', { method: 'POST' });
  assert.equal(calls.length, 1);
  assert.equal(recorded.length, 1);
});

test('FW14', async () => {
  const { host, calls } = fakeHost(new Response('{}', { status: 200 }));
  const { options, recorded } = makeOptions();
  installFetchWrapper(host, options);

  const requestObj = new Request('http://localhost:5173/api/app/signin', { method: 'POST' });
  await host.fetch(requestObj);
  assert.equal(calls.length, 1);
  assert.equal(calls[0]?.input, requestObj);
  assert.equal(calls[0]?.init, undefined);
  assert.equal(recorded.length, 0);
});

test('TR4', () => {
  assert.equal(shouldNotify(null, 0), true);
});

test('TR5', () => {
  assert.equal(shouldNotify(1000, 10999), false);
});

test('TR6', () => {
  assert.equal(shouldNotify(1000, 11000), true);
});
