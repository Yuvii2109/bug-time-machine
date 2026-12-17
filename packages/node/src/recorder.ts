import type { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { attachReplay } from '@btm/replay';
import type { DbOutcome, Item, JsonValue } from '@btm/shared';
import { currentContext } from './context.ts';
import type { RawDbCall } from './context.ts';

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

/** Records each DynamoDB call of the current invocation (plain DocumentClient values) into ctx.dbCalls. Recording is best effort: it never changes the app's call. */
export function attachRecorder(client: DynamoDBClient, tables: Record<string, string | undefined>): void {
  client.middlewareStack.add(
    (next, context) => async (args) => {
      const ctx = currentContext();
      if (ctx === undefined) return next(args);
      let call: Omit<RawDbCall, 'outcome'>;
      try {
        const { TableName, ...rest } = args.input as unknown as Record<string, unknown>;
        call = {
          op: (context.commandName ?? '').replace(/Command$/, ''),
          table: logicalName(tables, TableName),
          input: structuredClone(rest) as JsonRecord,
        };
      } catch {
        return next(args);
      }
      const result = await next(args).catch((err: unknown) => {
        ctx.dbCalls.push({ ...call, outcome: { kind: 'error', name: err instanceof Error ? err.name : 'NonError' } });
        throw err;
      });
      try {
        ctx.dbCalls.push({ ...call, outcome: outcomeOf(call.op, result.output) });
      } catch {
        // A result BTM cannot copy is not recorded; the app still gets it.
      }
      return result;
    },
    { step: 'initialize', name: 'btmRecorder', priority: 'normal' },
  );
}

/** CONTRACTS 4.2: attachReplay (priority high), then attachRecorder, on the same client and tables. Call it once per process. */
export function instrumentDynamo(client: DynamoDBClient, tables: Record<string, string | undefined>): void {
  attachReplay(client, tables);
  attachRecorder(client, tables);
}
