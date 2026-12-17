import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import type { Episode } from '@btm/shared';
import { makeStore } from '../src/store.ts';
import { attachFakeDynamo } from './fixtures/fake-dynamo.ts';
import type { FakeCall } from './fixtures/fake-dynamo.ts';

const base = new DynamoDBClient({ region: 'ap-southeast-2', credentials: { accessKeyId: 'test', secretAccessKey: 'test' } });
const fake = attachFakeDynamo(base);
const doc = DynamoDBDocumentClient.from(base);
const store = makeStore(doc, 'btm-b-btm');
const hero = '4bf92f3577b34da6a3ce929d0e0e4736';

function reset(answer: (call: FakeCall) => Record<string, unknown> = () => ({})): void {
  fake.calls.length = 0;
  fake.answer = answer;
}

function E(): Episode {
  return JSON.parse(readFileSync(fileURLToPath(new URL('../../../fixtures/episodes/hero.sample.json', import.meta.url)), 'utf8')) as Episode;
}

test('SQ1 queryTrace sends one consistent Query on the trace', async () => {
  reset(() => ({ Items: [{ pk: `TRACE#${hero}`, sk: 'EPISODE' }] }));
  assert.deepEqual(await store.queryTrace(hero), [{ pk: `TRACE#${hero}`, sk: 'EPISODE' }]);
  assert.equal(fake.calls.length, 1);
  assert.equal(fake.calls[0]?.op, 'Query');
  assert.deepEqual(fake.calls[0]?.input, {
    TableName: 'btm-b-btm',
    KeyConditionExpression: 'pk = :pk',
    ExpressionAttributeValues: { ':pk': `TRACE#${hero}` },
    ConsistentRead: true,
  });
});

test('SQ2 queryTrace follows LastEvaluatedKey', async () => {
  const key = { pk: `TRACE#${hero}`, sk: 'EPISODE' };
  let n = 0;
  reset(() => {
    n += 1;
    return n === 1 ? { Items: [{ pk: `TRACE#${hero}`, sk: 'EPISODE' }], LastEvaluatedKey: key } : { Items: [{ pk: `TRACE#${hero}`, sk: 'REPORT' }] };
  });
  assert.deepEqual(await store.queryTrace(hero), [
    { pk: `TRACE#${hero}`, sk: 'EPISODE' },
    { pk: `TRACE#${hero}`, sk: 'REPORT' },
  ]);
  assert.deepEqual(fake.calls[1]?.input.ExclusiveStartKey, key);
});

test('SQ3 putEpisode writes the BT2 item', async () => {
  reset();
  await store.putEpisode(hero, E(), 1798122600, 1797517900000);
  assert.equal(fake.calls.length, 1);
  assert.equal(fake.calls[0]?.op, 'PutItem');
  assert.deepEqual(fake.calls[0]?.input, {
    TableName: 'btm-b-btm',
    Item: {
      pk: `TRACE#${hero}`,
      sk: 'EPISODE',
      type: 'EPISODE',
      createdAt: '2026-12-17T14:31:40.000Z',
      expiresAt: 1798122600,
      bytes: 1380,
      json: JSON.stringify(E()),
    },
  });
});

test('SQ4 isPinned is false, then true', async () => {
  reset(() => ({}));
  assert.equal(await store.isPinned(hero), false);
  reset(() => ({ Item: { pk: `TRACE#${hero}`, sk: 'PIN' } }));
  assert.equal(await store.isPinned(hero), true);
  assert.equal(fake.calls[0]?.op, 'GetItem');
  assert.deepEqual(fake.calls[0]?.input, { TableName: 'btm-b-btm', Key: { pk: `TRACE#${hero}`, sk: 'PIN' }, ConsistentRead: true });
});

test('SQ5 deleteTrace deletes each item one at a time', async () => {
  reset((call) => {
    if (call.op === 'Query') return { Items: [{ pk: `TRACE#${hero}`, sk: 'CAP#00f067aa0ba902b7' }, { pk: `TRACE#${hero}`, sk: 'EPISODE' }] };
    return {};
  });
  assert.equal(await store.deleteTrace(hero), 2);
  assert.deepEqual(
    fake.calls.map((call) => call.op),
    ['GetItem', 'Query', 'DeleteItem', 'DeleteItem'],
  );
  assert.equal(fake.calls[1]?.input.ProjectionExpression, 'pk, sk');
  assert.deepEqual(
    fake.calls.slice(2).map((call) => (call.input.Key as { sk: string }).sk),
    ['CAP#00f067aa0ba902b7', 'EPISODE'],
  );
});

test('SQ6 a pinned trace is never deleted', async () => {
  reset(() => ({ Item: { pk: `TRACE#${hero}`, sk: 'PIN', type: 'PIN', bug: 1 } }));
  assert.equal(await store.deleteTrace(hero), 0);
  assert.equal(fake.calls.length, 1);
});
