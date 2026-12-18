import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { WithTimeMachineOptions } from '@btm/shared';
import { isKeepRecent, pendingTimes } from '../src/pending.ts';

const OPTS: WithTimeMachineOptions = {
  app: 'darwaza',
  captureCodes: ['NO_SUCH_ID'],
  tables: { AppTable: 'btm-yuvraj-app' },
  valueKinds: { email: 'email' },
};
const OPTSP: WithTimeMachineOptions = { ...OPTS, keepRecent: ['POST /api/app/dues/pay'] };

test('PD1 pendingTimes gives the one-day expiry and the 15-minute visibility, in whole seconds', () => {
  assert.deepEqual(pendingTimes(1797517800000), { expiresAt: 1797604200, hiddenAfter: 1797518700 });
});

test('PD2 isKeepRecent is true only for a route listed in keepRecent', () => {
  assert.equal(isKeepRecent('POST /api/app/dues/pay', OPTSP), true);
  assert.equal(isKeepRecent('POST /api/app/signin', OPTSP), false);
  assert.equal(isKeepRecent('POST /api/app/dues/pay', OPTS), false);
});
