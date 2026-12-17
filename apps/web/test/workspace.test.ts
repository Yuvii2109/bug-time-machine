/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ERROR_MESSAGES, TRACE_ID_RE } from '@btm/shared';

test('WS1 TRACE_ID_RE accepts the hero ref through the @btm/shared symlink', () => {
  assert.equal(TRACE_ID_RE.test('4bf92f3577b34da6a3ce929d0e0e4736'), true);
});

test('WS2 ERROR_MESSAGES.NO_SUCH_ID', () => {
  assert.equal(ERROR_MESSAGES.NO_SUCH_ID, 'No account with this email');
});
