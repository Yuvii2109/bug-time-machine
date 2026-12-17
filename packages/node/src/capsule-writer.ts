import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand } from '@aws-sdk/lib-dynamodb';
import { CAPSULE_MAX_BYTES } from '@btm/shared';
import type { BtmCrashLine, Capsule, Item } from '@btm/shared';
import { takeDailySlot } from './counters.ts';

/** One client per process, made on the first call. Never instrumented, so BTM's own writes never enter a tape. */
let client: DynamoDBDocumentClient | undefined;

export function btmDocumentClient(): DynamoDBDocumentClient {
  client ??= DynamoDBDocumentClient.from(new DynamoDBClient({}), { marshallOptions: { removeUndefinedValues: true } });
  return client;
}

function utf8Bytes(text: string): number {
  return new TextEncoder().encode(text).length;
}

/** The BT1 item of CONTRACTS 6.2. hiddenAfter is present only on a pending capsule. */
export function capItemOf(capsule: Capsule): Item {
  const json = JSON.stringify(capsule);
  return {
    pk: `TRACE#${capsule.traceId}`,
    sk: `CAP#${capsule.spanId}`,
    type: 'CAP',
    status: capsule.status,
    createdAt: capsule.createdAt,
    expiresAt: capsule.expiresAt,
    ...(capsule.hiddenAfter === null ? {} : { hiddenAfter: capsule.hiddenAfter }),
    bytes: utf8Bytes(json),
    json,
  };
}

/** Size check, then the daily slot, then one PutItem with no condition. Never throws: any throw gives 'write-failed'. */
export async function writeCapsule(capsule: Capsule, nowEpochMs: number): Promise<BtmCrashLine['reason']> {
  try {
    if (utf8Bytes(JSON.stringify(capsule)) > CAPSULE_MAX_BYTES) return 'too-large';
    if (!(await takeDailySlot('capsules', nowEpochMs))) return 'daily-cap';
    await btmDocumentClient().send(new PutCommand({ TableName: process.env.BTM_TABLE, Item: capItemOf(capsule) }));
    return 'stored';
  } catch {
    return 'write-failed';
  }
}
