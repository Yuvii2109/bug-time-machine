import { PutCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';
import type { QueryCommandInput } from '@aws-sdk/lib-dynamodb';
import { btmDocumentClient } from '@btm/node';
import type { CauseReport, Item, TraceId } from '@btm/shared';

export function traceQueryInput(
  tableName: string,
  traceId: TraceId,
  startKey?: Record<string, unknown>,
): QueryCommandInput {
  return {
    TableName: tableName,
    KeyConditionExpression: 'pk = :pk',
    ExpressionAttributeValues: { ':pk': `TRACE#${traceId}` },
    ConsistentRead: true,
    ...(startKey === undefined ? {} : { ExclusiveStartKey: startKey }),
  };
}

export async function loadTraceItems(traceId: TraceId): Promise<Item[]> {
  const table = process.env.BTM_TABLE;
  if (table === undefined || table === '') throw new Error('BTM_TABLE is not set');

  const items: Item[] = [];
  let startKey: Record<string, unknown> | undefined;
  do {
    const page = await btmDocumentClient().send(new QueryCommand(traceQueryInput(table, traceId, startKey)));
    items.push(...((page.Items ?? []) as Item[]));
    startKey = page.LastEvaluatedKey;
  } while (startKey !== undefined);
  return items;
}

export function analysisItemOf(report: CauseReport, expiresAt: number, nowEpochMs: number): Item {
  const json = JSON.stringify(report);
  return {
    pk: `TRACE#${report.traceId}`,
    sk: `ANALYSIS#${report.spanId}`,
    type: 'ANALYSIS',
    createdAt: new Date(nowEpochMs).toISOString(),
    verdict: report.verdict,
    bytes: new TextEncoder().encode(json).length,
    json,
    expiresAt,
  };
}

export async function putAnalysis(
  report: CauseReport,
  expiresAt: number,
  nowEpochMs: number,
): Promise<void> {
  const table = process.env.BTM_TABLE;
  if (table === undefined || table === '') throw new Error('BTM_TABLE is not set');
  await btmDocumentClient().send(
    new PutCommand({
      TableName: table,
      Item: analysisItemOf(report, expiresAt, nowEpochMs),
    }),
  );
}
