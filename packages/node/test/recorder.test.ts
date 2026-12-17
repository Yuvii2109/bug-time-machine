import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocument } from '@aws-sdk/lib-dynamodb';
import { runInContext } from '../src/context.ts';
import type { InvocationContext } from '../src/context.ts';
import { attachRecorder } from '../src/recorder.ts';
import { attachFakeDynamo } from './fixtures/fake-dynamo.ts';

const base = new DynamoDBClient({});
attachRecorder(base, { AppTable: 'btm-a-app' });
const fake = attachFakeDynamo(base);
const doc = DynamoDBDocument.from(base);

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

function reset(answer: () => Record<string, unknown>): void {
  fake.calls.length = 0;
  fake.answer = answer;
}

test('RC1 a get that finds nothing is recorded as not-found under the logical table name', async () => {
  reset(() => ({}));
  const ctx = newContext();
  await runInContext(ctx, () => doc.get({ TableName: 'btm-a-app', Key: { pk: 'ACCT#X', sk: 'ACCOUNT' } }));
  assert.deepEqual(ctx.dbCalls, [
    { op: 'GetItem', table: 'AppTable', input: { Key: { pk: 'ACCT#X', sk: 'ACCOUNT' } }, outcome: { kind: 'not-found' } },
  ]);
});

test('RC2 the same call outside runInContext records nothing and succeeds', async () => {
  reset(() => ({}));
  const ctx = newContext();
  const out = await doc.get({ TableName: 'btm-a-app', Key: { pk: 'ACCT#X', sk: 'ACCOUNT' } });
  assert.equal(out.Item, undefined);
  assert.deepEqual(ctx.dbCalls, []);
  assert.equal(fake.calls.length, 1);
});

test('RC3 a put that rejects is recorded as an error and the app still receives it', async () => {
  const failure = Object.assign(new Error('conditional request failed'), { name: 'ConditionalCheckFailedException' });
  reset(() => {
    throw failure;
  });
  const ctx = newContext();
  await assert.rejects(
    runInContext(ctx, () =>
      doc.put({ TableName: 'btm-a-app', Item: { pk: 'ACCT#X', sk: 'ACCOUNT' }, ConditionExpression: 'attribute_not_exists(pk)' }),
    ),
    (err: unknown) => err === failure,
  );
  assert.deepEqual(ctx.dbCalls, [
    {
      op: 'PutItem',
      table: 'AppTable',
      input: { Item: { pk: 'ACCT#X', sk: 'ACCOUNT' }, ConditionExpression: 'attribute_not_exists(pk)' },
      outcome: { kind: 'error', name: 'ConditionalCheckFailedException' },
    },
  ]);
});
