import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { Capsule, DbTapeEntry, Item, ShadowProbe } from '@btm/shared';
import {
  FakeTable,
  ReplayUnknownKeyError,
  familyOf,
  keyOf,
} from '../src/index.ts';

function readSample(): Capsule {
  const text = readFileSync(import.meta.dirname + '/../../../fixtures/capsules/hero.sample.json', 'utf8');
  return JSON.parse(text) as Capsule;
}

function heroTable(): FakeTable {
  const S = readSample();
  return new FakeTable({ dbTape: S.dbTape, probes: S.probes });
}

function K(pk: string): Item {
  return { pk, sk: 'ACCOUNT' };
}

const FT3_SENTENCE = 'AppTable: assumed no row for ACCT#… (another spelling of a key the capture saw)';

test('FT1', () => {
  const t = heroTable();
  assert.deepEqual(t.get('AppTable', K('ACCT#ashok.bhadra@example.com')), {
    pk: 'ACCT#ashok.bhadra@example.com',
    sk: 'ACCOUNT',
    userId: 'u_7c1e4a9b2d5f8036',
  });
  assert.deepEqual(t.assumptions, []);
});

test('FT2', () => {
  const t = heroTable();
  assert.equal(t.get('AppTable', K('ACCT#Ashok.Bhadra@Example.com')), null);
  assert.deepEqual(t.assumptions, []);
});

test('FT3', () => {
  const t = heroTable();
  assert.equal(t.get('AppTable', K('ACCT#ASHOK.BHADRA@EXAMPLE.COM')), null);
  assert.deepEqual(t.assumptions, [FT3_SENTENCE]);
});

test('FT4', () => {
  const t = heroTable();
  assert.equal(t.get('AppTable', K('ACCT# ashok.bhadra@example.com')), null);
  assert.deepEqual(t.assumptions, [FT3_SENTENCE]);
});

test('FT5', () => {
  const t = heroTable();
  assert.throws(
    () => t.get('AppTable', K('ACCT#kiran.rao@example.com')),
    (err: unknown) =>
      err instanceof ReplayUnknownKeyError && err.table === 'AppTable' && err.key === 'ACCT#…',
  );
  assert.ok(t.fatal instanceof ReplayUnknownKeyError);
});

test('FT6', () => {
  const t = heroTable();
  assert.throws(
    () => t.get('AppTable', { pk: 'USER#u_7c1e4a9b2d5f8036', sk: 'PROFILE' }),
    (err: unknown) =>
      err instanceof ReplayUnknownKeyError && err.table === 'AppTable' && err.key === 'USER#…',
  );
});

test('FT7', () => {
  const t = heroTable();
  const item: Item = { pk: 'ACCT#kiran.rao@example.com', sk: 'ACCOUNT', userId: 'u_0000000000000001' };
  assert.equal(t.put('AppTable', item, 'attribute_not_exists(pk)'), 'written');
  assert.deepEqual(t.assumptions, [
    'AppTable: assumed no row for ACCT#… (put-if-absent on a key the capture never saw)',
  ]);
  assert.deepEqual(t.get('AppTable', K('ACCT#kiran.rao@example.com')), item);
});

test('FT8', () => {
  const t = heroTable();
  const result = t.put(
    'AppTable',
    { pk: 'ACCT#ashok.bhadra@example.com', sk: 'ACCOUNT' },
    'attribute_not_exists(pk)',
  );
  assert.equal(result, 'condition-failed');
});

test('FT9', () => {
  assert.equal(heroTable().state('AppTable', K('ACCT#Ashok.Bhadra@Example.com')), 'absent');
});

test('FT10', () => {
  assert.equal(heroTable().state('AppTable', K('ACCT#ASHOK.BHADRA@EXAMPLE.COM')), 'unknown');
});

test('FT11', () => {
  assert.equal(keyOf({ pk: 'A#x', sk: 'B' }), '["A#x","B"]');
});

test('FT12', () => {
  assert.equal(
    familyOf({ pk: 'ACCT# Ashok@Example.com ', sk: 'ACCOUNT' }),
    '["ACCT#ashok@example.com","account"]',
  );
});

const CONDITIONAL_PUT: DbTapeEntry = {
  i: 0,
  op: 'PutItem',
  table: 'AppTable',
  input: {
    Item: { pk: 'ACCT#a@example.com', sk: 'ACCOUNT', userId: 'u_0000000000000001' },
    ConditionExpression: 'attribute_not_exists(pk)',
  },
  outcome: { kind: 'written' },
};

test('FT13 SD3', () => {
  const t = new FakeTable({ dbTape: [CONDITIONAL_PUT], probes: [] });
  assert.equal(t.state('AppTable', K('ACCT#a@example.com')), 'absent');
});

test('FT14 SD4', () => {
  const entry: DbTapeEntry = {
    ...CONDITIONAL_PUT,
    outcome: { kind: 'error', name: 'ConditionalCheckFailedException' },
  };
  const t = new FakeTable({ dbTape: [entry], probes: [] });
  assert.deepEqual(t.get('AppTable', K('ACCT#a@example.com')), {
    pk: 'ACCT#a@example.com',
    sk: 'ACCOUNT',
  });
});

test('FT15 SD5', () => {
  const entry: DbTapeEntry = {
    i: 0,
    op: 'Query',
    table: 'AppTable',
    input: {},
    outcome: { kind: 'items', items: [] },
  };
  const t = new FakeTable({ dbTape: [entry], probes: [] });
  assert.equal(t.state('AppTable', K('ACCT#a@example.com')), 'unknown');
});

test('FT16 first fact wins', () => {
  const entry: DbTapeEntry = {
    i: 0,
    op: 'GetItem',
    table: 'AppTable',
    input: { Key: K('ACCT#b@example.com') },
    outcome: { kind: 'not-found' },
  };
  const probe: ShadowProbe = {
    ofCall: 0,
    operator: 'lower',
    table: 'AppTable',
    key: K('ACCT#b@example.com'),
    found: true,
    item: { pk: 'ACCT#b@example.com', sk: 'ACCOUNT', userId: 'u_0000000000000002' },
  };
  const t = new FakeTable({ dbTape: [entry], probes: [probe] });
  assert.equal(t.state('AppTable', K('ACCT#b@example.com')), 'absent');
});

test('FT17 SD6', () => {
  const probe: ShadowProbe = {
    ofCall: 0,
    operator: 'lower',
    table: 'AppTable',
    key: K('ACCT#c@example.com'),
    found: false,
    item: null,
  };
  const t = new FakeTable({ dbTape: [], probes: [probe] });
  assert.equal(t.state('AppTable', K('ACCT#c@example.com')), 'absent');
});

test('FT18 R3 once', () => {
  const t = heroTable();
  t.get('AppTable', K('ACCT#ASHOK.BHADRA@EXAMPLE.COM'));
  t.get('AppTable', K('ACCT#ASHOK.BHADRA@EXAMPLE.COM'));
  assert.equal(t.assumptions.length, 1);
});

test('FT19 WR3', () => {
  const t = heroTable();
  t.delete('AppTable', K('ACCT#ashok.bhadra@example.com'));
  assert.equal(t.get('AppTable', K('ACCT#ashok.bhadra@example.com')), null);
  assert.equal(t.state('AppTable', K('ACCT#ashok.bhadra@example.com')), 'absent');
  assert.deepEqual(t.writes, []);
});
