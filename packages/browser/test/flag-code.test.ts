import { test } from 'node:test';
import assert from 'node:assert/strict';
import { flagCodeOf } from '../src/fetch-wrapper.ts';

test('BR9', () => {
  assert.equal(flagCodeOf(404, '{"code":"NO_SUCH_ID","message":"No account with this email"}'), 'NO_SUCH_ID');
});

test('BR10', () => {
  assert.equal(flagCodeOf(500, '{"message":"Something went wrong"}'), null);
});

test('BR11', () => {
  assert.equal(flagCodeOf(400, 'not json'), null);
});

test('BR12', () => {
  assert.equal(flagCodeOf(404, '{"code":"bad code"}'), null);
});

test('BR13', () => {
  assert.equal(flagCodeOf(200, '{"code":"NO_SUCH_ID"}'), null);
});
