import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import { ROUTES } from '../src/handler.ts';
import { getPlayground } from '../src/routes/playground.ts';
import { makeStore } from '../src/store.ts';
import { ev, fakeStore } from './fixtures/events.ts';
import { attachFakeDynamo } from './fixtures/fake-dynamo.ts';

function makeFakeDoc() {
  const client = new DynamoDBClient({
    region: 'ap-southeast-2',
    credentials: { accessKeyId: 'test', secretAccessKey: 'test' },
  });
  const fake = attachFakeDynamo(client);
  return { doc: DynamoDBDocumentClient.from(client), fake };
}

const C1 = {
  pk: 'PLAYGROUND',
  sk: 'BUG#1',
  type: 'CARD',
  bug: 1,
  title: "#1 Capital letters in the email: 'No account'",
  ticketId: '4bf92f3577b34da6a3ce929d0e0e4736',
  tryIt: 'Sign up as test.user@example.com, then sign in as Test.User@Example.com.',
  expiresAt: 1814313600,
};

const CARD1 = {
  bug: 1,
  title: "#1 Capital letters in the email: 'No account'",
  ticketId: '4bf92f3577b34da6a3ce929d0e0e4736',
  tryIt: 'Sign up as test.user@example.com, then sign in as Test.User@Example.com.',
};

test('PL1', async () => {
  const { doc, fake } = makeFakeDoc();
  fake.answer = () => ({ Items: [{ ...C1, bug: 2, sk: 'BUG#2' }, C1] });
  const out = await makeStore(doc, 'btm-b-btm').listPins();
  assert.deepEqual(out, [CARD1, { ...CARD1, bug: 2 }]);
  for (const card of out) {
    assert.deepEqual(Object.keys(card), ['bug', 'title', 'ticketId', 'tryIt']);
  }
  assert.equal(fake.calls.length, 1);
  assert.equal(fake.calls[0]?.op, 'Query');
  assert.deepEqual(fake.calls[0]?.input, {
    TableName: 'btm-b-btm',
    KeyConditionExpression: 'pk = :pk',
    ExpressionAttributeValues: { ':pk': 'PLAYGROUND' },
  });
});

test('PL2', async () => {
  const { doc, fake } = makeFakeDoc();
  fake.answer = () => ({ Items: [{ ...C1, title: undefined }, { ...C1, ticketId: 'XYZ' }] });
  const out = await makeStore(doc, 'btm-b-btm').listPins();
  assert.deepEqual(out, []);
});

test('PL3', async () => {
  const res = await getPlayground(ev('GET /api/btm/playground'), fakeStore({ listPins: [CARD1] }));
  assert.equal(res.statusCode, 200);
  assert.equal(
    res.body,
    '{"v":1,"cards":[{"bug":1,"title":"#1 Capital letters in the email: \'No account\'","ticketId":"4bf92f3577b34da6a3ce929d0e0e4736","tryIt":"Sign up as test.user@example.com, then sign in as Test.User@Example.com."}]}',
  );
});

test('PL4', async () => {
  const res = await getPlayground(ev('GET /api/btm/playground'), fakeStore({ listPins: [] }));
  assert.equal(res.body, '{"v":1,"cards":[]}');
});

test('PL5', () => {
  assert.ok(Object.keys(ROUTES).includes('GET /api/btm/playground'));
});
