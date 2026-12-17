import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocument } from '@aws-sdk/lib-dynamodb';
import { FakeTable, withFakeTable } from '@btm/replay';
import { runInContext } from '../src/context.ts';
import type { InvocationContext } from '../src/context.ts';
import { instrumentDynamo } from '../src/recorder.ts';
import { attachFakeDynamo } from './fixtures/fake-dynamo.ts';
import type { FakeDynamo } from './fixtures/fake-dynamo.ts';

/** A new base client per test: instrumentDynamo, then the fake, then Darwaza's doc construction on top. */
function setup(): { fake: FakeDynamo; doc: DynamoDBDocument } {
  const base = new DynamoDBClient({});
  instrumentDynamo(base, { AppTable: 'btm-a-app' });
  const fake = attachFakeDynamo(base);
  return { fake, doc: DynamoDBDocument.from(base) };
}

function newContext(): InvocationContext {
  return {
    traceId: '4bf92f3577b34da6a3ce929d0e0e4736',
    spanId: '00f067aa0ba902b7',
    timeEpoch: 1797517800000,
    tz: ':UTC',
    options: { app: 'darwaza', captureCodes: [], tables: { AppTable: 'btm-a-app' } },
    dbCalls: [],
    logs: [],
    scrubber: null,
  };
}

test('IN1 outside a replay the recorder records the get and the call reaches the end of the stack', async () => {
  const { fake, doc } = setup();
  const ctx = newContext();
  await runInContext(ctx, () => doc.get({ TableName: 'btm-a-app', Key: { pk: 'ACCT#X', sk: 'ACCOUNT' } }));
  assert.deepEqual(ctx.dbCalls, [
    { op: 'GetItem', table: 'AppTable', input: { Key: { pk: 'ACCT#X', sk: 'ACCOUNT' } }, outcome: { kind: 'not-found' } },
  ]);
  assert.equal(fake.calls.length, 1);
});

test('IN2 inside a replay btmReplay answers first: no Item, nothing recorded, the end of the stack is never reached', async () => {
  const { fake, doc } = setup();
  const ctx = newContext();
  const table = new FakeTable({
    dbTape: [{ i: 0, op: 'GetItem', table: 'AppTable', input: { Key: { pk: 'ACCT#X', sk: 'ACCOUNT' } }, outcome: { kind: 'not-found' } }],
    probes: [],
  });
  const out = await runInContext(ctx, () => withFakeTable(table, () => doc.get({ TableName: 'btm-a-app', Key: { pk: 'ACCT#X', sk: 'ACCOUNT' } })));
  assert.equal('Item' in out, false);
  assert.deepEqual(ctx.dbCalls, []);
  assert.equal(fake.calls.length, 0);
});
