import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { Capsule } from '@btm/shared';
import { classifyLeaf, getAtPath, leafRoleOf, setAtPath } from '../src/index.ts';

function readS(): Capsule {
  const text = readFileSync(import.meta.dirname + '/../../../fixtures/capsules/hero.sample.json', 'utf8');
  return JSON.parse(text) as Capsule;
}

test('CK1', () => assert.equal(classifyLeaf('password', 'x'), 'secret'));
test('CK2', () => assert.equal(classifyLeaf('email', 'Ashok.Bhadra@Example.com'), 'email'));
test('CK3', () => assert.equal(classifyLeaf('pk', 'ACCT#ashok.bhadra@example.com'), 'email'));
test('CK4', () => assert.equal(classifyLeaf('sk', 'ACCOUNT'), 'id'));
test('CK5', () => assert.equal(classifyLeaf('userId', 'u_7c1e4a9b2d5f8036'), 'id'));
test('CK6', () => assert.equal(classifyLeaf('pk', 'USER#u_7c1e4a9b2d5f8036'), 'id'));
test('CK7', () => assert.equal(classifyLeaf('name', 'Kiran Rao'), 'text'));
test('CK8', () => assert.equal(classifyLeaf('amount', '1,00,000', { amount: 'amount' }), 'amount'));
test('CK9', () => assert.equal(classifyLeaf('createdAt', '2026-12-17T14:30:00.000Z'), 'id'));
test('CK10', () => assert.equal(classifyLeaf('note', ''), 'id'));
test('CK11', () => assert.equal(classifyLeaf('passId', 'p_0123456789abcdef'), 'secret'));
test('CK12', () => assert.equal(leafRoleOf('request.body.email'), 'input'));
test('CK13', () => assert.equal(leafRoleOf('request.pathParameters.id'), 'input'));
test('CK14', () => assert.equal(leafRoleOf('dbTape[0].input.Key.pk'), 'lookup'));
test('CK15', () => assert.equal(leafRoleOf('probes[0].item.pk'), 'stored'));
test('CK16', () => assert.equal(leafRoleOf('request.headers.traceparent'), 'structural'));
test('CK17', () => assert.equal(leafRoleOf('dbTape[0].input.ConditionExpression'), 'structural'));
test('CK18', () => assert.equal(leafRoleOf('dbTape[0].input.ExpressionAttributeValues[":pk"]'), 'lookup'));
test('CK19', () => assert.equal(leafRoleOf('probes[0].item["first name"]'), 'stored'));
test('CK20', () => assert.equal(leafRoleOf('dbTape[0].input.ExpressionAttributeValues.x.y'), 'structural'));
test('LR1', () => assert.equal(leafRoleOf('request.body'), 'input'));
test('LR2', () => assert.equal(leafRoleOf('dbTape[1].outcome.items[2].name'), 'stored'));
test('LR3', () => assert.equal(leafRoleOf('dbTape[0].input.Item.vehicles[0].slot'), 'stored'));
test('LR4', () => assert.equal(leafRoleOf('dbTape[0].op'), 'structural'));
test('PA1', () => assert.equal(getAtPath(readS(), 'dbTape[0].input.Key.pk'), 'ACCT#Ashok.Bhadra@Example.com'));
test('PA2', () => {
  const S = readS();
  const copy = setAtPath(S, 'request.body.email', 'x@example.com');
  assert.equal(getAtPath(copy, 'request.body.email'), 'x@example.com');
  assert.equal(getAtPath(S, 'request.body.email'), 'Ashok.Bhadra@Example.com');
});
test('PA3', () => assert.equal(getAtPath(readS(), 'request.body.missing'), undefined));
test('PA4', () => assert.equal(getAtPath({ item: { 'first name': 'Kiran' } }, 'item["first name"]'), 'Kiran'));

test('classifyLeaf ignores inherited valueKinds keys', () => {
  const kinds = { email: 'email' } as const;
  assert.equal(classifyLeaf('constructor', 'kiran.rao@example.com', kinds), 'email');
  assert.equal(classifyLeaf('toString', 'plain words', kinds), 'text');
});

test('getAtPath gives undefined for a path that does not parse', () => {
  const root = { a: { b: 'x' } };
  assert.equal(getAtPath(root, 'a..b'), undefined);
  assert.equal(getAtPath(root, 'a b'), undefined);
  assert.equal(getAtPath(root, 'a["\\x"]'), undefined);
  assert.equal(getAtPath(root, 'a.'), undefined);
  assert.equal(getAtPath({ a: ['x'] }, 'a[0].'), undefined);
});

test('getAtPath reads own properties only', () => {
  assert.equal(getAtPath({ a: {} }, 'a.constructor'), undefined);
  assert.equal(getAtPath({ a: ['x'] }, 'a.length'), undefined);
  assert.equal(getAtPath({ a: ['x'] }, 'a[0]'), 'x');
});

test('setAtPath replaces existing leaves only', () => {
  assert.deepEqual(setAtPath({ a: {} }, 'a.b', 'x'), { a: {} });
  assert.deepEqual(setAtPath({ items: [] as string[] }, 'items[2]', 'x'), { items: [] });
  assert.deepEqual(setAtPath({ a: 'y' }, 'a b', 'x'), { a: 'y' });
  assert.deepEqual(setAtPath({ a: 'y' }, 'a.', 'x'), { a: 'y' });
  assert.deepEqual(setAtPath({ a: 'y' }, 'a', 'x'), { a: 'x' });
  assert.deepEqual(setAtPath({ items: ['y'] }, 'items.length', 'x'), { items: ['y'] });
});

test('setAtPath never writes through an inherited member', () => {
  setAtPath({}, '__proto__.polluted', 'x');
  setAtPath({ a: {} }, 'a.constructor.prototype.polluted', 'x');
  assert.equal(Object.hasOwn(Object.prototype, 'polluted'), false);
});
