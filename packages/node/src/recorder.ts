import type { DynamoDBClient } from '@aws-sdk/client-dynamodb';

export function attachRecorder(client: DynamoDBClient, tables: Record<string, string | undefined>): void {
  throw new Error('not implemented');
}
