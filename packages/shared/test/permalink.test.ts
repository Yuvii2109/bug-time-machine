import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GITHUB_REPO } from '../src/constants.ts';
import { permalink } from '../src/permalink.ts';

const SITE = {
  fn: 'signIn',
  path: 'apps/darwaza-api/src/auth/signin.ts',
  line: 14,
};
const SHA = '3f9c2e1a7b4d5e6f8091a2b3c4d5e6f708192a3b';

test('P1', () => {
  assert.equal(
    permalink(SITE, SHA, 'ORG/REPO'),
    'https://github.com/ORG/REPO/blob/3f9c2e1a7b4d5e6f8091a2b3c4d5e6f708192a3b/apps/darwaza-api/src/auth/signin.ts#L14',
  );
});

test('P2', () => {
  assert.equal(permalink(SITE, 'unknown'), null);
});

test('P3', () => {
  assert.equal(permalink(null, SHA), null);
});

test('P4', () => {
  assert.equal(
    permalink(SITE, SHA),
    'https://github.com/' + GITHUB_REPO + '/blob/' + SHA + '/apps/darwaza-api/src/auth/signin.ts#L14',
  );
});

test('P5', () => {
  assert.equal(permalink(SITE, SHA.toUpperCase()), null);
});
