import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatTraceparent, isTraceId, parseTraceparent, randomHex } from '../src/ids.ts';
import { TRACE_ID_RE } from '../src/constants.ts';

test('I1 parseTraceparent of a valid header', () => {
  assert.deepEqual(parseTraceparent('00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01'), {
    traceId: '4bf92f3577b34da6a3ce929d0e0e4736',
    spanId: '00f067aa0ba902b7',
  });
});

test('I2 parseTraceparent with the trace id in uppercase', () => {
  assert.equal(parseTraceparent('00-4BF92F3577B34DA6A3CE929D0E0E4736-00f067aa0ba902b7-01'), null);
});

test('I3 parseTraceparent with an all-zero trace id', () => {
  assert.equal(parseTraceparent('00-00000000000000000000000000000000-00f067aa0ba902b7-01'), null);
});

test('I4 parseTraceparent with an all-zero span id', () => {
  assert.equal(parseTraceparent('00-4bf92f3577b34da6a3ce929d0e0e4736-0000000000000000-01'), null);
});

test('I5 parseTraceparent with version ff', () => {
  assert.equal(parseTraceparent('ff-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01'), null);
});

test('I6 formatTraceparent', () => {
  assert.equal(
    formatTraceparent('4bf92f3577b34da6a3ce929d0e0e4736', '00f067aa0ba902b7'),
    '00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01',
  );
});

test('I7 randomHex(16) matches TRACE_ID_RE', () => {
  assert.equal(TRACE_ID_RE.test(randomHex(16)), true);
});

test('I8 isTraceId(42)', () => {
  assert.equal(isTraceId(42), false);
});
