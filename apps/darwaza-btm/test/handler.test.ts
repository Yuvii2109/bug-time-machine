import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ddb, doc } from '@darwaza/api/db';
import { runInContext } from '@btm/node';
import type { InvocationContext } from '@btm/node';
import { btmOptions } from '../src/handler.ts';
import { attachFakeDynamo } from './fixtures/fake-dynamo.ts';

const fake = attachFakeDynamo(ddb);

function newContext(): InvocationContext {
  return {
    traceId: '4bf92f3577b34da6a3ce929d0e0e4736',
    spanId: '00f067aa0ba902b7',
    timeEpoch: 1797517800000,
    tz: ':UTC',
    options: btmOptions,
    dbCalls: [],
    logs: [],
    scrubber: null,
  };
}

test('WB1', async () => {
  const ctx = newContext();
  await runInContext(ctx, () => doc.get({ TableName: 'AppTable', Key: { pk: 'ACCT#X', sk: 'ACCOUNT' } }));
  assert.equal(ctx.dbCalls.length, 1);
  assert.equal(ctx.dbCalls[0]?.op, 'GetItem');
  assert.equal(ctx.dbCalls[0]?.table, 'AppTable');
  assert.equal(fake.calls.length, 1);
});
