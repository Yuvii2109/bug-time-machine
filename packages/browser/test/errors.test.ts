import { test } from 'node:test';
import assert from 'node:assert/strict';
import { errorFromBody } from '../src/errors.ts';

test('ER1', () => {
  assert.deepEqual(
    errorFromBody(404, '{"code":"NO_SUCH_TICKET","message":"No such ticket. It may have been deleted."}'),
    { code: 'NO_SUCH_TICKET', message: 'No such ticket. It may have been deleted.' },
  );
});

test('ER2', () => {
  assert.deepEqual(
    errorFromBody(500, '{"message":"Something went wrong","ref":"4bf92f3577b34da6a3ce929d0e0e4736"}'),
    { message: 'Something went wrong', ref: '4bf92f3577b34da6a3ce929d0e0e4736' },
  );
});

test('ER3', () => {
  assert.deepEqual(errorFromBody(500, '{"message":"Something went wrong"}'), {
    message: 'Something went wrong',
  });
});

test('ER4', () => {
  assert.deepEqual(errorFromBody(429, '{"message":"Too Many Requests"}'), {
    code: 'RATE_LIMITED',
    message: 'Too many requests right now. Try again in a minute.',
  });
});

test('ER5', () => {
  assert.deepEqual(errorFromBody(500, '{"message":"Internal Server Error"}'), {
    code: 'HTTP_500',
    message: 'Something went wrong. Try again.',
  });
});

test('ER6', () => {
  assert.deepEqual(errorFromBody(503, 'not json'), {
    code: 'HTTP_503',
    message: 'Something went wrong. Try again.',
  });
});

test('ER7', () => {
  assert.deepEqual(errorFromBody(500, '{"message":"Something went wrong","ref":"xyz"}'), {
    message: 'Something went wrong',
  });
});

test('ER8', () => {
  assert.deepEqual(
    errorFromBody(429, '{"code":"DEMO_QUOTA","message":"Demo quota reached, try tomorrow"}'),
    { code: 'DEMO_QUOTA', message: 'Demo quota reached, try tomorrow' },
  );
});
