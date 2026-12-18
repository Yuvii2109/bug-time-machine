import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import type { WithTimeMachineOptions } from '@btm/shared';
import type { RawDbCall } from '../src/context.ts';
import { runProbes } from '../src/probes.ts';
import { attachFakeDynamo } from './fixtures/fake-dynamo.ts';
import type { FakeCall } from './fixtures/fake-dynamo.ts';

const base = new DynamoDBClient({});
const fake = attachFakeDynamo(base);
const doc = DynamoDBDocumentClient.from(base);

const O: WithTimeMachineOptions = {
  app: 'darwaza',
  captureCodes: ['NO_SUCH_ID'],
  tables: { AppTable: 'btm-yuvraj-app' },
  probes: [{ table: 'AppTable', keyAttribute: 'pk', attributes: ['pk', 'sk', 'userId'] }],
};
const FOUND_PK = 'ACCT#test.user@example.com';
const PR1_ITEM = { pk: FOUND_PK, sk: 'ACCOUNT', userId: 'u_7c1e4a9b2d5f8036' };

function C(pk: string): RawDbCall {
  return { op: 'GetItem', table: 'AppTable', input: { Key: { pk, sk: 'ACCOUNT' } }, outcome: { kind: 'not-found' } };
}

function pkOf(call: FakeCall): unknown {
  const key = call.input.Key;
  return typeof key === 'object' && key !== null && 'pk' in key ? key.pk : undefined;
}

function defaultAnswer(call: FakeCall): Record<string, unknown> {
  return pkOf(call) === FOUND_PK ? { Item: { ...PR1_ITEM, name: 'Test User' } } : {};
}

/** Each row starts with no recorded calls and the default answer. */
function reset(answer: (call: FakeCall) => Record<string, unknown> = defaultAnswer): void {
  fake.calls.length = 0;
  fake.answer = answer;
}

test('PR1 a capitals key gives one lower probe with the projection and ConsistentRead false; the item keeps only the declared attributes', async () => {
  reset();
  const probes = await runProbes([C('ACCT#Test.User@Example.com')], O, doc);
  assert.equal(fake.calls.length, 1);
  assert.equal(fake.calls[0]?.op, 'GetItem');
  assert.deepEqual(fake.calls[0]?.input, {
    TableName: 'btm-yuvraj-app',
    Key: { pk: FOUND_PK, sk: 'ACCOUNT' },
    ProjectionExpression: '#a0, #a1, #a2',
    ExpressionAttributeNames: { '#a0': 'pk', '#a1': 'sk', '#a2': 'userId' },
    ConsistentRead: false,
  });
  assert.deepEqual(probes, [{ ofCall: 0, operator: 'lower', table: 'AppTable', key: { pk: FOUND_PK, sk: 'ACCOUNT' }, found: true, item: PR1_ITEM }]);
});

test('PR2 a space and capitals key gives lower, trim and canonical; only canonical finds the row', async () => {
  reset();
  const probes = await runProbes([C('ACCT# Test.User@Example.com')], O, doc);
  assert.deepEqual(probes.map((p) => p.operator), ['lower', 'trim', 'canonical']);
  assert.deepEqual(probes.map((p) => p.key.pk), ['ACCT# test.user@example.com', 'ACCT#Test.User@Example.com', FOUND_PK]);
  assert.deepEqual(probes.map((p) => p.found), [false, false, true]);
  assert.deepEqual(probes.map((p) => p.item), [null, null, PR1_ITEM]);
});

test('PR3 a key every operator leaves unchanged gives no probe', async () => {
  reset();
  assert.deepEqual(await runProbes([C(FOUND_PK)], O, doc), []);
  assert.equal(fake.calls.length, 0);
});

test('PR4 a GetItem that found its row gives no probe', async () => {
  reset();
  const call: RawDbCall = { ...C('ACCT#Test.User@Example.com'), outcome: { kind: 'found', item: { pk: 'ACCT#x', sk: 'ACCOUNT' } } };
  assert.deepEqual(await runProbes([call], O, doc), []);
  assert.equal(fake.calls.length, 0);
});

test('PR5 options without probes give no probe', async () => {
  reset();
  const withoutProbes: WithTimeMachineOptions = { app: O.app, captureCodes: O.captureCodes, tables: O.tables };
  assert.deepEqual(await runProbes([C('ACCT#Test.User@Example.com')], withoutProbes, doc), []);
  assert.equal(fake.calls.length, 0);
});

test('PR6 probes stop at PROBES_MAX in total: the third call gets none', async () => {
  reset();
  const probes = await runProbes([C('ACCT# Test.User@Example.com'), C('ACCT# Kiran.Rao@Example.com'), C('ACCT#Asha.Menon@Example.com')], O, doc);
  assert.equal(probes.length, 6);
  assert.deepEqual(probes.map((p) => p.ofCall), [0, 0, 0, 1, 1, 1]);
  assert.equal(fake.calls.length, 6);
});

test('PR7 a probe that throws is skipped and not recorded, and runProbes does not reject', async () => {
  reset((call) => {
    if (pkOf(call) === 'ACCT# test.user@example.com') {
      const err = new Error('throttled');
      err.name = 'ProvisionedThroughputExceededException';
      throw err;
    }
    return defaultAnswer(call);
  });
  const probes = await runProbes([C('ACCT# Test.User@Example.com')], O, doc);
  assert.deepEqual(probes.map((p) => p.operator), ['trim', 'canonical']);
});

test('PR8 a key attribute that is not a string gives no probe', async () => {
  reset();
  assert.deepEqual(await runProbes([{ ...C('x'), input: { Key: { pk: 42, sk: 'ACCOUNT' } } }], O, doc), []);
  assert.equal(fake.calls.length, 0);
});

test('PR9 a decomposed lowercase key gives one nfc probe with the composed spelling', async () => {
  reset();
  const probes = await runProbes([C('ACCT#jose\u{0301}@example.com')], O, doc);
  assert.equal(probes.length, 1);
  assert.equal(probes[0]?.operator, 'nfc');
  const pk = probes[0]?.key.pk;
  assert.equal(pk, 'ACCT#jos\u{e9}@example.com');
  assert.equal(typeof pk === 'string' ? [...pk.slice('ACCT#'.length)].length : -1, 16);
});
