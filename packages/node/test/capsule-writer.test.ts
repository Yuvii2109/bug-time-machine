import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { Capsule } from '@btm/shared';
import { btmDocumentClient, capItemOf, writeCapsule } from '../src/capsule-writer.ts';
import { attachFakeDynamo } from './fixtures/fake-dynamo.ts';
import type { FakeCall } from './fixtures/fake-dynamo.ts';

const NOW = 1797517800000;
const fake = attachFakeDynamo(btmDocumentClient());
let savedTable: string | undefined;

before(() => {
  savedTable = process.env.BTM_TABLE;
  process.env.BTM_TABLE = 'btm-yuvraj-btm';
});

after(() => {
  if (savedTable === undefined) delete process.env.BTM_TABLE;
  else process.env.BTM_TABLE = savedTable;
});

/** The parsed 8.1 sample; with n, labels.route is a string of n letters x. */
function S(n?: number): Capsule {
  const capsule = JSON.parse(readFileSync(new URL('../../../fixtures/capsules/hero.sample.json', import.meta.url), 'utf8')) as Capsule;
  if (n !== undefined) capsule.labels.route = 'x'.repeat(n);
  return capsule;
}

function reset(answer: (call: FakeCall) => Record<string, unknown> = () => ({})): void {
  fake.calls.length = 0;
  fake.answer = answer;
}

function named(name: string): Error {
  return Object.assign(new Error('request failed'), { name });
}

function ops(): string[] {
  return fake.calls.map((call) => call.op);
}

test('CW1 capItemOf builds the BT1 item, with no hiddenAfter key', () => {
  const capsule = S();
  const item = capItemOf(capsule);
  assert.deepEqual(item, {
    pk: 'TRACE#4bf92f3577b34da6a3ce929d0e0e4736',
    sk: 'CAP#00f067aa0ba902b7',
    type: 'CAP',
    status: 'saved',
    createdAt: '2026-12-17T14:30:00.000Z',
    expiresAt: 1798122600,
    bytes: 2874,
    json: JSON.stringify(capsule),
  });
  assert.equal('hiddenAfter' in item, false);
});

test('CW2 a pending capsule keeps hiddenAfter', () => {
  const capsule: Capsule = { ...S(), status: 'pending', hiddenAfter: 1797518700, expiresAt: 1797604200 };
  const item = capItemOf(capsule);
  assert.equal(item.status, 'pending');
  assert.equal(item.hiddenAfter, 1797518700);
  assert.equal(item.expiresAt, 1797604200);
  assert.equal(item.bytes, 2882);
});

test('CW3 16,385 bytes is too-large, with no call', async () => {
  reset();
  assert.equal(await writeCapsule(S(13518), NOW), 'too-large');
  assert.deepEqual(ops(), []);
});

test('CW4 16,384 bytes is stored: UpdateItem, then PutItem', async () => {
  reset();
  assert.equal(await writeCapsule(S(13517), NOW), 'stored');
  assert.deepEqual(ops(), ['UpdateItem', 'PutItem']);
});

test('CW5 the cap reached gives daily-cap, with no PutItem', async () => {
  reset((call) => {
    if (call.op === 'UpdateItem') throw named('ConditionalCheckFailedException');
    return {};
  });
  assert.equal(await writeCapsule(S(), NOW), 'daily-cap');
  assert.deepEqual(ops(), ['UpdateItem']);
});

test('CW6 a PutItem that throws gives write-failed', async () => {
  reset((call) => {
    if (call.op === 'PutItem') throw named('InternalServerError');
    return {};
  });
  assert.equal(await writeCapsule(S(), NOW), 'write-failed');
});

test('CW7 any other counter error gives write-failed, with no PutItem', async () => {
  reset((call) => {
    if (call.op === 'UpdateItem') throw named('ProvisionedThroughputExceededException');
    return {};
  });
  assert.equal(await writeCapsule(S(), NOW), 'write-failed');
  assert.deepEqual(ops(), ['UpdateItem']);
});

test('CW8 the PutItem input is the BT1 item with no condition', async () => {
  reset();
  const capsule = S();
  await writeCapsule(capsule, NOW);
  const put = fake.calls.find((call) => call.op === 'PutItem');
  assert.deepEqual(put?.input, { TableName: 'btm-yuvraj-btm', Item: capItemOf(capsule) });
});
