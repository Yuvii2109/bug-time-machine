import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TRACE_ID_RE } from '@btm/shared';
import { newSpanId, newTabId, newTraceId } from '../src/ids.ts';

test('ID1', () => {
  assert.match(newTraceId(), TRACE_ID_RE);
});

test('ID2', () => {
  assert.match(newSpanId(), /^[0-9a-f]{16}$/);
  assert.match(newTabId(), /^[0-9a-f]{16}$/);
});

test('ID3', () => {
  assert.notEqual(newTraceId(), newTraceId());
});
