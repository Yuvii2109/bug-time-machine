import type { FakeTable } from './fake-table.ts';
import { AsyncLocalStorage } from 'node:async_hooks';
import { ConditionalCheckFailedException } from '@aws-sdk/client-dynamodb';
import type { Item } from '@btm/shared';
import type { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { ReplayUnsupportedError } from './errors.ts';

export type MiddlewareArgs = { input: Record<string, unknown> };
export type MiddlewareNext = (args: MiddlewareArgs) => Promise<{ output: Record<string, unknown> }>;

const tableStorage = new AsyncLocalStorage<FakeTable>();

export function attachReplay(client: DynamoDBClient, tables: Record<string, string | undefined>): void {
  type Middleware = Parameters<typeof client.middlewareStack.add>[0];
  const add = client.middlewareStack.add.bind(client.middlewareStack) as unknown as (
    middleware: Middleware,
    options: { step: 'initialize'; name: string; priority: 'high' },
  ) => void;
  add(replayMiddleware(tables) as unknown as Middleware, {
    step: 'initialize',
    name: 'btmReplay',
    priority: 'high',
  });
}

export function withFakeTable<T>(table: FakeTable, fn: () => Promise<T>): Promise<T> {
  return tableStorage.run(table, fn);
}

export function activeFakeTable(): FakeTable | null {
  return tableStorage.getStore() ?? null;
}

export function replayMiddleware(tables: Record<string, string | undefined>):
  (next: MiddlewareNext, context: { commandName?: string }) => MiddlewareNext {
  return (next, context) => async (args) => {
    const table = activeFakeTable();
    if (table === null) {
      return next(args);
    }

    const logicalTable = Object.entries(tables).find(([, physical]) => physical === args.input.TableName)?.[0];
    if (logicalTable === undefined) {
      const error = new ReplayUnsupportedError('unknown table');
      table.fatal = error;
      throw error;
    }

    const commandName = context.commandName ?? '';
    if (commandName === 'GetItemCommand') {
      const item = table.get(logicalTable, args.input.Key as Item);
      return item === null
        ? { output: { $metadata: {} } }
        : { output: { $metadata: {}, Item: item } };
    }

    if (commandName === 'PutItemCommand') {
      const expression = args.input.ConditionExpression;
      const condition = expression === undefined
        ? 'none'
        : expression === 'attribute_not_exists(pk)'
          ? expression
          : null;
      if (condition === null) {
        const error = new ReplayUnsupportedError('PutItem condition');
        table.fatal = error;
        throw error;
      }
      const result = table.put(logicalTable, args.input.Item as Item, condition);
      if (result === 'condition-failed') {
        throw new ConditionalCheckFailedException({
          message: 'The conditional request failed',
          $metadata: {},
        });
      }
      return { output: { $metadata: {} } };
    }

    if (commandName === 'DeleteItemCommand' && args.input.ConditionExpression === undefined) {
      table.delete(logicalTable, args.input.Key as Item);
      return { output: { $metadata: {} } };
    }

    const op = commandName.endsWith('Command')
      ? commandName.slice(0, -'Command'.length)
      : commandName;
    const error = new ReplayUnsupportedError(op);
    table.fatal = error;
    throw error;
  };
}
