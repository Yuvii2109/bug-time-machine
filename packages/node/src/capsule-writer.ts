import type { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import type { BtmCrashLine, Capsule, Item } from '@btm/shared';

export function btmDocumentClient(): DynamoDBDocumentClient {
  throw new Error('not implemented');
}

export function capItemOf(capsule: Capsule): Item {
  throw new Error('not implemented');
}

export function writeCapsule(capsule: Capsule, nowEpochMs: number): Promise<BtmCrashLine['reason']> {
  throw new Error('not implemented');
}
