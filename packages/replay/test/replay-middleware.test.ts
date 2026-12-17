import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { Capsule, Item } from '@btm/shared';
import { ConditionalCheckFailedException } from '@aws-sdk/client-dynamodb';
import {
  FakeTable,
  ReplayUnsupportedError,
  activeFakeTable,
  replayMiddleware,
  withFakeTable,
} from '../src/index.ts';
import type { MiddlewareArgs } from '../src/index.ts';

function readS(): Capsule {
  const text = readFileSync(import.meta.dirname + '/../../../fixtures/capsules/hero.sample.json', 'utf8');
  return JSON.parse(text) as Capsule;
}

function K(pk: string): Item {
  return { pk, sk: 'ACCOUNT' };
}

const oldAllowed = process.env.BTM_REPLAY_ALLOWED;
before(() => { process.env.BTM_REPLAY_ALLOWED = 'true'; });
after(() => {
  if (oldAllowed === undefined) delete process.env.BTM_REPLAY_ALLOWED;
  else process.env.BTM_REPLAY_ALLOWED = oldAllowed;
});

function table(): FakeTable {
  const S = readS();
  return new FakeTable({ dbTape: S.dbTape, probes: S.probes });
}

function mw() {
  return replayMiddleware({ AppTable: 'btm-a-app' });
}

test('MW1', async () => {
  const t = table();
  const next = async () => { throw new Error('next called'); };
  const args = { input: { TableName: 'btm-a-app', Key: K('ACCT#ashok.bhadra@example.com') } };
  const result = await withFakeTable(t, () => mw()(next, { commandName: 'GetItemCommand' })(args));
  assert.deepEqual(result, { output: { $metadata: {}, Item: { ...K('ACCT#ashok.bhadra@example.com'), userId: 'u_7c1e4a9b2d5f8036' } } });
  assert.equal(activeFakeTable(), null);
});

test('MW2', async () => {
  const t = table();
  const next = async () => { throw new Error('next called'); };
  const result = await withFakeTable(t, () => mw()(next, { commandName: 'GetItemCommand' })({
    input: { TableName: 'btm-a-app', Key: K('ACCT#Ashok.Bhadra@Example.com') },
  }));
  assert.deepEqual(result, { output: { $metadata: {} } });
});

test('MW3', async () => {
  const t = table();
  const next = async () => { throw new Error('next called'); };
  await assert.rejects(
    withFakeTable(t, () => mw()(next, { commandName: 'QueryCommand' })({ input: { TableName: 'btm-a-app' } })),
    (err: unknown) => err instanceof ReplayUnsupportedError && err.op === 'Query' && t.fatal === err,
  );
});

test('MW4', async () => {
  const t = table();
  const next = async () => { throw new Error('next called'); };
  await assert.rejects(
    withFakeTable(t, () => mw()(next, { commandName: 'PutItemCommand' })({
      input: { TableName: 'btm-a-app', Item: K('ACCT#ashok.bhadra@example.com'), ConditionExpression: 'attribute_not_exists(pk)' },
    })),
    (err: unknown) => err instanceof ConditionalCheckFailedException,
  );
});

test('MW5', async () => {
  const t = table();
  const next = async () => { throw new Error('next called'); };
  await assert.rejects(
    withFakeTable(t, () => mw()(next, { commandName: 'GetItemCommand' })({ input: { TableName: 'other-table', Key: K('ACCT#ashok.bhadra@example.com') } })),
    (err: unknown) => err instanceof ReplayUnsupportedError && err.op === 'unknown table',
  );
});

test('MW6', async () => {
  const middleware = mw();
  const args = { input: { TableName: 'btm-a-app', Key: K('ACCT#ashok.bhadra@example.com') } };
  const reply = { output: { $metadata: {} } };
  const seen: MiddlewareArgs[] = [];
  const next = async (received: MiddlewareArgs) => { seen.push(received); return reply; };
  assert.equal(await middleware(next, { commandName: 'GetItemCommand' })(args), reply);
  assert.equal(seen.length, 1);
  assert.equal(seen[0], args);
});

test('MW7', async () => {
  const t = table();
  const next = async () => { throw new Error('next called'); };
  await assert.rejects(
    withFakeTable(t, () => mw()(next, { commandName: 'PutItemCommand' })({
      input: { TableName: 'btm-a-app', Item: K('ACCT#d@example.com'), ConditionExpression: 'attribute_exists(pk)' },
    })),
    (err: unknown) => err instanceof ReplayUnsupportedError && err.op === 'PutItem condition',
  );
});

test('MW8', async () => {
  const t = table();
  const next = async () => { throw new Error('next called'); };
  const key = K('ACCT#ashok.bhadra@example.com');
  const result = await withFakeTable(t, () => mw()(next, { commandName: 'DeleteItemCommand' })({
    input: { TableName: 'btm-a-app', Key: key },
  }));
  assert.deepEqual(result, { output: { $metadata: {} } });
  assert.equal(t.state('AppTable', key), 'absent');
});
