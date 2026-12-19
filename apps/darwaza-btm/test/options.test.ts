import { test } from 'node:test';
import assert from 'node:assert/strict';
import { btmOptions } from '../src/btm-options.ts';
import { storedAmountEqualsScreen, validOnMatchesSocietyDate } from '../src/expectations.ts';

test('BO1', () => {
  const { captureCodes, valueLists, ...rest } = btmOptions;
  assert.deepEqual(captureCodes, ['NO_SUCH_ID', 'DISPOSABLE_EMAIL']);
  assert.equal(valueLists?.length, 1);
  const rule = valueLists?.[0];
  assert.deepEqual({ name: rule?.name, field: rule?.field, part: rule?.part }, { name: 'disposable-domains', field: 'email', part: 'domain' });
  assert.equal(rule?.has('mailinator.com'), true);
  assert.equal(rule?.has('example.com'), false);
  assert.deepEqual(rest, {
    app: 'darwaza',
    allowHeaders: ['x-darwaza-user'],
    tables: { AppTable: process.env.APP_TABLE ?? 'AppTable' },
    probes: [{ table: 'AppTable', keyAttribute: 'pk', attributes: ['pk', 'sk', 'userId'] }],
    valueKinds: {
      email: 'email',
      name: 'text',
      guestName: 'text',
      phone: 'text',
      amount: 'amount',
      amountPaise: 'amount',
      flat: 'id',
      head: 'id',
      when: 'id',
      validOn: 'id',
      type: 'id',
      slot: 'id',
      importedFrom: 'id',
    },
    labels: {
      routes: {
        'POST /api/app/signup': 'sign-up',
        'POST /api/app/signin': 'sign-in',
        'GET /api/app/me': 'home',
        'GET /api/app/guests/{id}/pass': 'guest pass',
        'POST /api/app/dues/pay': 'pay dues',
        'POST /api/app/guests/preapprove': 'pre-approve guest',
      },
      storedBy: { 'ACCT#': 'sign-up', 'USER#': 'sign-up', 'PASS#': 'pre-approve guest' },
    },
    keepRecent: ['POST /api/app/dues/pay', 'POST /api/app/guests/preapprove'],
    expectations: { 'POST /api/app/dues/pay': storedAmountEqualsScreen, 'POST /api/app/guests/preapprove': validOnMatchesSocietyDate },
  });
});
