import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import { dayKey, takeDailySlot } from '../src/counters.ts';
import { attachFakeDynamo } from './fixtures/fake-dynamo.ts';

const base = new DynamoDBClient({});
const fake = attachFakeDynamo(base);
const doc = DynamoDBDocumentClient.from(base);

function reset(answer: () => Record<string, unknown> = () => ({})): void {
  fake.calls.length = 0;
  fake.answer = answer;
}

function named(name: string): Error {
  return Object.assign(new Error('request failed'), { name });
}

test('CT1 dayKey of the hero instant', () => {
  assert.equal(dayKey(1797517800000), '2026-12-17');
});

test('CT2 dayKey at 00:00:00.000 UTC', () => {
  assert.equal(dayKey(1797465600000), '2026-12-17');
});

test('CT3 dayKey one millisecond earlier', () => {
  assert.equal(dayKey(1797465599999), '2026-12-16');
});

test('CT4 takeDailySlot sends exactly AP9 and returns true', async () => {
  reset();
  assert.equal(await takeDailySlot('capsules', 1797517800000, doc, 'btm-yuvraj-btm'), true);
  assert.equal(fake.calls.length, 1);
  assert.equal(fake.calls[0]?.op, 'UpdateItem');
  assert.deepEqual(fake.calls[0]?.input, {
    TableName: 'btm-yuvraj-btm',
    Key: { pk: 'COUNTER#2026-12-17', sk: 'capsules' },
    UpdateExpression: 'SET #e = if_not_exists(#e, :exp) ADD #n :one',
    ConditionExpression: 'attribute_not_exists(#n) OR #n < :cap',
    ExpressionAttributeNames: { '#n': 'n', '#e': 'expiresAt' },
    ExpressionAttributeValues: { ':one': 1, ':exp': 1797724800, ':cap': 2000 },
  });
});

test('CT5 ConditionalCheckFailedException gives false', async () => {
  reset(() => {
    throw named('ConditionalCheckFailedException');
  });
  assert.equal(await takeDailySlot('capsules', 1797517800000, doc, 'btm-yuvraj-btm'), false);
});

test('CT6 any other error rejects with that same error object', async () => {
  const failure = named('ProvisionedThroughputExceededException');
  reset(() => {
    throw failure;
  });
  await assert.rejects(takeDailySlot('capsules', 1797517800000, doc, 'btm-yuvraj-btm'), (err: unknown) => err === failure);
});

test('CT7 analyses and episodes use their own sort key and cap', async () => {
  reset();
  await takeDailySlot('analyses', 1797517800000, doc, 'btm-yuvraj-btm');
  await takeDailySlot('episodes', 1797517800000, doc, 'btm-yuvraj-btm');
  const keys = fake.calls.map((call) => (call.input.Key as { sk: string }).sk);
  const caps = fake.calls.map((call) => (call.input.ExpressionAttributeValues as { ':cap': number })[':cap']);
  assert.deepEqual(keys, ['analyses', 'episodes']);
  assert.deepEqual(caps, [300, 2000]);
});
