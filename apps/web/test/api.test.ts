/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { messageOf, resultOf } from '../src/api.ts';

test('AR1', () => {
  assert.deepEqual(
    resultOf(200, null, null, '{"userId":"u_2b8d4f6a1c3e5079","name":"Kiran Rao","flat":"D-449"}'),
    {
      ok: true,
      status: 200,
      data: { userId: 'u_2b8d4f6a1c3e5079', name: 'Kiran Rao', flat: 'D-449' },
      ref: null,
    },
  );
});

test('AR2', () => {
  assert.deepEqual(
    resultOf(
      404,
      '4bf92f3577b34da6a3ce929d0e0e4736',
      null,
      '{"code":"NO_SUCH_ID","message":"No account with this email"}',
    ),
    {
      ok: false,
      status: 404,
      error: { code: 'NO_SUCH_ID', message: 'No account with this email' },
      ref: '4bf92f3577b34da6a3ce929d0e0e4736',
      quota: false,
    },
  );
});

test('AR3', () => {
  const res = resultOf(
    404,
    null,
    'quota',
    '{"code":"NO_SUCH_ID","message":"No account with this email"}',
  );
  assert.equal(res.ok, false);
  assert.equal(res.ref, null);
  assert.equal(res.quota, true);
});

test('AR4', () => {
  const res = resultOf(
    404,
    null,
    'not-stored',
    '{"code":"NO_SUCH_ID","message":"No account with this email"}',
  );
  assert.equal(res.ok, false);
  assert.equal(res.ref, null);
  assert.equal(res.quota, false);
});

test('AR5', () => {
  const res = resultOf(
    500,
    '4bf92f3577b34da6a3ce929d0e0e4736',
    null,
    '{"message":"Something went wrong","ref":"4bf92f3577b34da6a3ce929d0e0e4736"}',
  );
  assert.equal(res.ok, false);
  assert.deepEqual(res.error, {
    message: 'Something went wrong',
    ref: '4bf92f3577b34da6a3ce929d0e0e4736',
  });
  assert.equal(res.ref, '4bf92f3577b34da6a3ce929d0e0e4736');
});

test('AR6', () => {
  assert.deepEqual(resultOf(0, null, null, ''), {
    ok: false,
    status: 0,
    error: { code: 'NETWORK', message: 'Could not reach the server. Try again.' },
    ref: null,
    quota: false,
  });
});

test('AR7', () => {
  const res = resultOf(200, null, null, 'oops');
  assert.equal(res.ok, false);
  assert.deepEqual(res.error, { code: 'HTTP_200', message: 'Something went wrong. Try again.' });
});

test('AR8', () => {
  const res = resultOf(404, 'nope', null, '{"message":"Not Found"}');
  assert.equal(res.ok, false);
  assert.deepEqual(res.error, { code: 'HTTP_404', message: 'Something went wrong. Try again.' });
  assert.equal(res.ref, null);
});

test('MS1', () => {
  assert.equal(messageOf({ code: 'NO_SUCH_ID', message: 'anything' }), 'No account with this email');
});

test('MS2', () => {
  assert.equal(
    messageOf({ code: 'RATE_LIMITED', message: 'Too many requests right now. Try again in a minute.' }),
    'Too many requests right now. Try again in a minute.',
  );
});

test('MS3', () => {
  assert.equal(
    messageOf({ message: 'Something went wrong', ref: '4bf92f3577b34da6a3ce929d0e0e4736' }),
    'Something went wrong. Reference: 4bf92f3577b34da6a3ce929d0e0e4736',
  );
});

test('MS4', () => {
  assert.equal(messageOf({ message: 'Something went wrong' }), 'Something went wrong.');
});

test('MS5', () => {
  assert.equal(messageOf({ code: 'SOMETHING_NEW', message: '<b>x</b>' }), 'Something went wrong. Try again.');
});
