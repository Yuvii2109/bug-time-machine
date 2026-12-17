import { UpdateCommand } from '@aws-sdk/lib-dynamodb';
import type { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import { COUNTER_TTL_SECONDS, DAILY_CAPS } from '@btm/shared';
import { btmDocumentClient } from './capsule-writer.ts';

export type CounterKind = 'capsules' | 'episodes' | 'analyses';

const DAY_MS = 86_400_000;
const DAY_SECONDS = 86_400;

/** The UTC date of the instant, "YYYY-MM-DD". */
export function dayKey(nowEpochMs: number): string {
  return new Date(nowEpochMs).toISOString().slice(0, 10);
}

function isCapReached(err: unknown): boolean {
  return typeof err === 'object' && err !== null && (err as { name?: unknown }).name === 'ConditionalCheckFailedException';
}

/** CONTRACTS 6.4 AP9: true when the day's count went up, false when the cap is reached. Any other error goes to the caller. */
export async function takeDailySlot(kind: CounterKind, nowEpochMs: number, doc?: DynamoDBDocumentClient, tableName?: string): Promise<boolean> {
  const table = tableName ?? process.env.BTM_TABLE;
  if (table === undefined || table === '') throw new Error('BTM_TABLE is not set');
  const dayStartSeconds = Math.floor(nowEpochMs / DAY_MS) * DAY_SECONDS;
  try {
    await (doc ?? btmDocumentClient()).send(
      new UpdateCommand({
        TableName: table,
        Key: { pk: `COUNTER#${dayKey(nowEpochMs)}`, sk: kind },
        UpdateExpression: 'SET #e = if_not_exists(#e, :exp) ADD #n :one',
        ConditionExpression: 'attribute_not_exists(#n) OR #n < :cap',
        ExpressionAttributeNames: { '#n': 'n', '#e': 'expiresAt' },
        ExpressionAttributeValues: { ':one': 1, ':exp': dayStartSeconds + COUNTER_TTL_SECONDS, ':cap': DAILY_CAPS[kind] },
      }),
    );
    return true;
  } catch (err) {
    if (isCapReached(err)) return false;
    throw err;
  }
}
