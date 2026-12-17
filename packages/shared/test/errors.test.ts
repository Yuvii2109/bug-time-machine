import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AppError, isAppError } from '../src/errors.ts';

test('AE1 isAppError of a @btm/shared AppError', () => {
  assert.equal(isAppError(new AppError('NO_SUCH_ID', 404)), true);
});

test('AE2 isAppError of an AppError-shaped error from another class', () => {
  const foreign = Object.assign(new Error('No account with this email'), { name: 'AppError', code: 'NO_SUCH_ID', status: 404 });
  assert.equal(isAppError(foreign), true);
});

test('AE3 isAppError of a TypeError', () => {
  assert.equal(isAppError(new TypeError('x')), false);
});

test('AE4 isAppError(null)', () => {
  assert.equal(isAppError(null), false);
});

test('AE5 isAppError of the string AppError', () => {
  assert.equal(isAppError('AppError'), false);
});
