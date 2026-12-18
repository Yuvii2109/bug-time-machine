import { test } from 'node:test';
import assert from 'node:assert/strict';
import { btmOptions } from '../src/btm-options.ts';

test('BO1', () => {
  assert.deepEqual(btmOptions, {
    app: 'darwaza',
    captureCodes: ['NO_SUCH_ID'],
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
    valueLists: [],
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
    keepRecent: [],
    expectations: {},
  });
});
