import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { ExpectationContext, HttpResult } from '@btm/shared';
import { storedAmountEqualsScreen, validOnMatchesSocietyDate } from '../src/expectations.ts';

const R: HttpResult = { statusCode: 201, body: '{}' };

function W(v: string): ExpectationContext['writes'] {
  return [{ table: 'AppTable', item: { pk: 'PASS#p_0123456789abcdef', sk: 'PASS', validOn: v } }];
}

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

test('EX4', () => {
  const held = validOnMatchesSocietyDate.holds({
    body: { when: 'tomorrow' },
    response: R,
    writes: W('2026-12-18'),
    timeEpoch: 1797534600000,
    env: { SOCIETY_TZ: 'Asia/Kolkata' },
  });
  assert.equal(held, false);
});

test('EX5', () => {
  const held = validOnMatchesSocietyDate.holds({
    body: { when: 'tomorrow' },
    response: R,
    writes: W('2026-12-19'),
    timeEpoch: 1797534600000,
    env: { SOCIETY_TZ: 'Asia/Kolkata' },
  });
  assert.equal(held, true);
});

test('EX6', () => {
  const held = validOnMatchesSocietyDate.holds({
    body: { when: 'tomorrow' },
    response: R,
    writes: W('2026-12-18'),
    timeEpoch: 1797517800000,
    env: { SOCIETY_TZ: 'Asia/Kolkata' },
  });
  assert.equal(held, true);
});

test('EX7', () => {
  const held = validOnMatchesSocietyDate.holds({
    body: { when: 'tomorrow' },
    response: R,
    writes: W('2026-12-18'),
    timeEpoch: 1797534600000,
    env: {},
  });
  assert.equal(held, false);
});
