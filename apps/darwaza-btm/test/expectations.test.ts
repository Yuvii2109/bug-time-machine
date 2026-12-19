import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { HttpResult } from '@btm/shared';
import { storedAmountEqualsScreen } from '../src/expectations.ts';

const R: HttpResult = { statusCode: 201, body: '{}' };

test('EX1', () => {
  const held = storedAmountEqualsScreen.holds({
    body: { head: 'corpus', amount: '1,00,000' },
    response: R,
    writes: [{ table: 'AppTable', item: { pk: 'USER#u_7c1e4a9b2d5f8036', sk: 'PAY#pay_0123456789abcdef', amountPaise: 100 } }],
    timeEpoch: 1797517800000,
    env: {},
  });
  assert.equal(held, false);
});

test('EX2', () => {
  const held = storedAmountEqualsScreen.holds({
    body: { head: 'corpus', amount: '1,00,000' },
    response: R,
    writes: [{ table: 'AppTable', item: { pk: 'USER#u_7c1e4a9b2d5f8036', sk: 'PAY#pay_0123456789abcdef', amountPaise: 10000000 } }],
    timeEpoch: 1797517800000,
    env: {},
  });
  assert.equal(held, true);
});

test('EX3', () => {
  const held = storedAmountEqualsScreen.holds({
    body: { head: 'corpus', amount: '1,00,000' },
    response: R,
    writes: [],
    timeEpoch: 1797517800000,
    env: {},
  });
  assert.equal(held, true);
});
