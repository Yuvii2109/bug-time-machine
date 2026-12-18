import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { Capsule, CauseReport } from '@btm/shared';
import { analysisItemOf, traceQueryInput } from '../src/store.ts';

const ref = '4bf92f3577b34da6a3ce929d0e0e4736';

function readCapsule(): Capsule {
  return JSON.parse(
    readFileSync(import.meta.dirname + '/../../../fixtures/capsules/hero.sample.json', 'utf8'),
  ) as Capsule;
}

function readReport(): CauseReport {
  return JSON.parse(
    readFileSync(import.meta.dirname + '/../../../fixtures/reports/hero.sample.json', 'utf8'),
  ) as CauseReport;
}

test('ST1', () => {
  assert.deepEqual(traceQueryInput('btm-a-btm', ref), {
    TableName: 'btm-a-btm',
    KeyConditionExpression: 'pk = :pk',
    ExpressionAttributeValues: { ':pk': 'TRACE#4bf92f3577b34da6a3ce929d0e0e4736' },
    ConsistentRead: true,
  });
});

test('ST2', () => {
  assert.deepEqual(
    traceQueryInput('btm-a-btm', ref, {
      pk: 'TRACE#4bf92f3577b34da6a3ce929d0e0e4736',
      sk: 'CAP#00f067aa0ba902b7',
    }),
    {
      TableName: 'btm-a-btm',
      KeyConditionExpression: 'pk = :pk',
      ExpressionAttributeValues: { ':pk': 'TRACE#4bf92f3577b34da6a3ce929d0e0e4736' },
      ConsistentRead: true,
      ExclusiveStartKey: {
        pk: 'TRACE#4bf92f3577b34da6a3ce929d0e0e4736',
        sk: 'CAP#00f067aa0ba902b7',
      },
    },
  );
});

test('ST3', () => {
  const report = readReport();
  assert.deepEqual(analysisItemOf(report, 1798122600, 1797517900000), {
    pk: 'TRACE#4bf92f3577b34da6a3ce929d0e0e4736',
    sk: 'ANALYSIS#00f067aa0ba902b7',
    type: 'ANALYSIS',
    createdAt: '2026-12-17T14:31:40.000Z',
    verdict: 'reproduced',
    bytes: 8153,
    json: JSON.stringify(report),
    expiresAt: 1798122600,
  });
});
