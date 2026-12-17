import type { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';

export type CounterKind = 'capsules' | 'episodes' | 'analyses';

export function dayKey(nowEpochMs: number): string {
  throw new Error('not implemented');
}

export function takeDailySlot(kind: CounterKind, nowEpochMs: number, doc?: DynamoDBDocumentClient, tableName?: string): Promise<boolean> {
  throw new Error('not implemented');
}
