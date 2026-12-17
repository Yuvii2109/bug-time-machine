import type { FakeTable } from './fake-table.ts';
import type { DynamoDBClient } from '@aws-sdk/client-dynamodb';

export type MiddlewareArgs = { input: Record<string, unknown> };
export type MiddlewareNext = (args: MiddlewareArgs) => Promise<{ output: Record<string, unknown> }>;

export function attachReplay(client: DynamoDBClient, tables: Record<string, string | undefined>): void {
  throw new Error('not implemented');
}

export function withFakeTable<T>(table: FakeTable, fn: () => Promise<T>): Promise<T> {
  throw new Error('not implemented');
}

export function activeFakeTable(): FakeTable | null {
  throw new Error('not implemented');
}

export function replayMiddleware(tables: Record<string, string | undefined>):
  (next: MiddlewareNext, context: { commandName?: string }) => MiddlewareNext {
  throw new Error('not implemented');
}
