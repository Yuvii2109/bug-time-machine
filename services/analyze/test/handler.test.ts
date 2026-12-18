import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { HttpApiEvent } from '@btm/shared';
import { handler } from '../src/handler.ts';

const E: HttpApiEvent = {
  version: '2.0',
  routeKey: 'POST /api/btm/tickets/{id}/analyze',
  rawPath: '/api/btm/tickets/4bf92f3577b34da6a3ce929d0e0e4736/analyze',
  rawQueryString: '',
  headers: {},
  pathParameters: { id: '4bf92f3577b34da6a3ce929d0e0e4736' },
  isBase64Encoded: false,
  requestContext: {
    routeKey: 'POST /api/btm/tickets/{id}/analyze',
    requestId: 'test-1',
    timeEpoch: 1797517900000,
    http: {
      method: 'POST',
      path: '/api/btm/tickets/4bf92f3577b34da6a3ce929d0e0e4736/analyze',
    },
  },
};

test('HS1 AnalyzeFn returns the NOT_FOUND result', async () => {
  assert.deepEqual(await handler(E, { awsRequestId: 'test-1', functionName: 'AnalyzeFn' }), {
    statusCode: 404,
    headers: { 'content-type': 'application/json; charset=utf-8' },
    body: '{"code":"NOT_FOUND","message":"No such route"}',
  });
});
