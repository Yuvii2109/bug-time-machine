import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { HttpApiEvent } from '@btm/shared';
import { reduceEvent } from '../src/headers.ts';

function input(): HttpApiEvent {
  return {
    version: '2.0',
    routeKey: 'POST /api/app/signin',
    rawPath: '/api/app/signin',
    rawQueryString: '',
    headers: {
      'content-type': 'application/json',
      traceparent: '00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01',
      'x-forwarded-for': '203.0.113.7',
      'user-agent': 'test',
      referer: 'https://example.com/',
      authorization: 'Bearer x',
      cookie: 'a=b',
      'x-darwaza-user': 'u_7c1e4a9b2d5f8036',
    },
    cookies: ['a=b'],
    body: '{}',
    isBase64Encoded: false,
    requestContext: {
      routeKey: 'POST /api/app/signin',
      requestId: 'test-1',
      timeEpoch: 1797517800000,
      http: { method: 'POST', path: '/api/app/signin', sourceIp: '203.0.113.7' },
    },
  };
}

test('HD1 keeps only allowed headers, drops cookies, reduces http to method and path', () => {
  const out = reduceEvent(input(), ['x-darwaza-user']);
  assert.deepEqual(Object.keys(out.headers).sort(), ['content-type', 'traceparent', 'x-darwaza-user']);
  assert.equal('cookies' in out, false);
  assert.deepEqual(out.requestContext.http, { method: 'POST', path: '/api/app/signin' });
});

test('HD2 the input object is unchanged', () => {
  const event = input();
  const before = structuredClone(event);
  reduceEvent(event, ['x-darwaza-user']);
  assert.deepEqual(event, before);
});
