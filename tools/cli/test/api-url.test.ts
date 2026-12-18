import { test } from 'node:test';
import assert from 'node:assert/strict';
import { apiUrl } from '../src/api-url.ts';

test('CL1', () => {
  assert.equal(apiUrl('https://x.example.com/', {}, null), 'https://x.example.com');
});

test('CL2', () => {
  assert.equal(
    apiUrl(undefined, {}, 'TEAM_ACCOUNT_ID=1\nBTM_API_URL=https://abc.execute-api.ap-southeast-2.amazonaws.com\n'),
    'https://abc.execute-api.ap-southeast-2.amazonaws.com',
  );
});

test('CL3', () => {
  assert.equal(apiUrl('ftp://x', {}, null), null);
});

test('AU1', () => {
  assert.equal(apiUrl(undefined, { BTM_API_URL: 'http://127.0.0.1:8787/' }, null), 'http://127.0.0.1:8787');
});

test('AU2', () => {
  assert.equal(
    apiUrl('https://a.example.com', { BTM_API_URL: 'https://b.example.com' }, 'BTM_API_URL=https://c.example.com\n'),
    'https://a.example.com',
  );
});

test('AU3', () => {
  assert.equal(
    apiUrl(undefined, { BTM_API_URL: 'https://b.example.com' }, 'BTM_API_URL=https://c.example.com\n'),
    'https://b.example.com',
  );
});

test('AU4', () => {
  assert.equal(
    apiUrl(undefined, { BTM_API_URL: '' }, 'BTM_API_URL=https://c.example.com\r\n'),
    'https://c.example.com',
  );
});

test('AU5', () => {
  assert.equal(apiUrl(undefined, {}, 'BTM_API_URL=\n'), null);
  assert.equal(apiUrl(undefined, {}, null), null);
});

test('AU6', () => {
  assert.equal(apiUrl('http://example.com', {}, null), null);
});
