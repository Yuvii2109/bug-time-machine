import { test } from 'node:test';
import assert from 'node:assert/strict';
import { appErrorResult, crashResult, readJsonBody } from '../src/http.ts';
import { AppError } from '../src/errors.ts';
import type { HttpApiEvent } from '../src/types.ts';

function eventWithBody(body: string | undefined): HttpApiEvent {
  const event: HttpApiEvent = {
    version: '2.0',
    routeKey: 'POST /api/app/signin',
    rawPath: '/api/app/signin',
    rawQueryString: '',
    headers: {},
    isBase64Encoded: false,
    requestContext: {
      routeKey: 'POST /api/app/signin',
      requestId: 'req-1',
      timeEpoch: 1765958400000,
      http: { method: 'POST', path: '/api/app/signin' },
    },
  };
  if (body !== undefined) event.body = body;
  return event;
}

function thrown(fn: () => unknown): unknown {
  try {
    fn();
  } catch (err) {
    return err;
  }
  throw new Error('expected a throw');
}

test('H1 crashResult(null)', () => {
  assert.deepEqual(crashResult(null), {
    statusCode: 500,
    headers: { 'content-type': 'application/json; charset=utf-8' },
    body: '{"message":"Something went wrong"}',
  });
});

test('H2 crashResult with a ref', () => {
  assert.equal(
    crashResult('4bf92f3577b34da6a3ce929d0e0e4736').body,
    '{"message":"Something went wrong","ref":"4bf92f3577b34da6a3ce929d0e0e4736"}',
  );
});

test('H3 appErrorResult(new AppError(NO_SUCH_ID, 404))', () => {
  const result = appErrorResult(new AppError('NO_SUCH_ID', 404));
  assert.equal(result.statusCode, 404);
  assert.equal(result.body, '{"code":"NO_SUCH_ID","message":"No account with this email"}');
});

test('H4 readJsonBody parses a small JSON body', () => {
  assert.deepEqual(readJsonBody(eventWithBody('{"email":"a@example.com"}'), 2048), { email: 'a@example.com' });
});

test('H5 readJsonBody with bad JSON throws BAD_JSON 400', () => {
  const err = thrown(() => readJsonBody(eventWithBody('{bad'), 2048));
  assert.equal(err instanceof AppError, true);
  assert.equal((err as AppError).code, 'BAD_JSON');
  assert.equal((err as AppError).status, 400);
});

test('H6 readJsonBody over maxBytes throws TOO_LARGE 413', () => {
  const err = thrown(() => readJsonBody(eventWithBody('a'.repeat(2049)), 2048));
  assert.equal(err instanceof AppError, true);
  assert.equal((err as AppError).code, 'TOO_LARGE');
  assert.equal((err as AppError).status, 413);
});

test('H7 readJsonBody with no body', () => {
  assert.equal(readJsonBody(eventWithBody(undefined), 2048), null);
});
