import { test } from 'node:test';
import assert from 'node:assert/strict';
import { codeOfError, formatSignature } from '../src/signature.ts';
import { AppError } from '../src/errors.ts';

function thrown(fn: () => unknown): unknown {
  try {
    fn();
  } catch (err) {
    return err;
  }
  throw new Error('expected a throw');
}

test('SG1 AppError gives its code', () => {
  assert.equal(codeOfError(new AppError('NO_SUCH_ID', 404)), 'NO_SUCH_ID');
});

test('SG2 TypeError from reading .map of undefined', () => {
  const list = undefined as unknown as string[];
  assert.equal(codeOfError(thrown(() => list.map((x) => x))), 'TypeError');
});

test('SG3 Error with a string code', () => {
  assert.equal(codeOfError(Object.assign(new Error('x'), { code: 'ECONNREFUSED' })), 'Error/ECONNREFUSED');
});

test('SG4 the error from btoa of non-Latin-1 text', () => {
  assert.equal(codeOfError(thrown(() => btoa(JSON.stringify({ g: 'राहुल शर्मा' })))), 'InvalidCharacterError');
});

test('SG5 Error named ConditionalCheckFailedException', () => {
  assert.equal(
    codeOfError(Object.assign(new Error('x'), { name: 'ConditionalCheckFailedException' })),
    'ConditionalCheckFailedException',
  );
});

test('SG6 a thrown string', () => {
  assert.equal(codeOfError('boom'), 'NonError');
});

test('SG7 formatSignature with no site', () => {
  assert.equal(formatSignature('HTTP_502', null), 'HTTP_502 @ unknown');
});

test('SG8 formatSignature with the hero site', () => {
  assert.equal(
    formatSignature('NO_SUCH_ID', { fn: 'signIn', path: 'apps/darwaza-api/src/auth/signin.ts', line: 14 }),
    'NO_SUCH_ID @ signIn, apps/darwaza-api/src/auth/signin.ts:14',
  );
});

test('SG9 an AppError from another copy of the class (like Darwaza\'s) gives its code', () => {
  const foreign = Object.assign(new Error('No account with this email'), { name: 'AppError', code: 'NO_SUCH_ID', status: 404 });
  assert.equal(codeOfError(foreign), 'NO_SUCH_ID');
});
