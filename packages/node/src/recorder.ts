import type { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import type { DbOutcome, Item, JsonValue } from '@btm/shared';
import { currentContext } from './context.ts';

type JsonRecord = { [key: string]: JsonValue };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function logicalName(tables: Record<string, string | undefined>, physical: unknown): string {
  for (const [logical, name] of Object.entries(tables)) {
    if (name !== undefined && name === physical) return logical;
  }
  return '(unknown table)';
}

function outcomeOf(op: string, output: unknown): DbOutcome {
  const out = isRecord(output) ? output : {};
  if (op === 'GetItem') {
    return isRecord(out.Item) ? { kind: 'found', item: structuredClone(out.Item) as Item } : { kind: 'not-found' };
  }
  if (op === 'Query' || op === 'Scan') {
    return { kind: 'items', items: Array.isArray(out.Items) ? (structuredClone(out.Items) as Item[]) : [] };
  }
  return { kind: 'written' };
}

/** Records each DynamoDB call of the current invocation (plain DocumentClient values) into ctx.dbCalls. */
export function attachRecorder(client: DynamoDBClient, tables: Record<string, string | undefined>): void {
  client.middlewareStack.add(
    (next, context) => async (args) => {
      const ctx = currentContext();
      if (ctx === undefined) return next(args);
      const op = (context.commandName ?? '').replace(/Command$/, '');
      const { TableName, ...rest } = args.input as unknown as Record<string, unknown>;
      const table = logicalName(tables, TableName);
      const input = structuredClone(rest) as JsonRecord;
      try {
        const result = await next(args);
        ctx.dbCalls.push({ op, table, input, outcome: outcomeOf(op, result.output) });
        return result;
      } catch (err) {
        ctx.dbCalls.push({ op, table, input, outcome: { kind: 'error', name: err instanceof Error ? err.name : 'NonError' } });
        throw err;
      }
    },
    { step: 'initialize', name: 'btmRecorder', priority: 'normal' },
  );
}
