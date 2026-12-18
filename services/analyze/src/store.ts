import type { QueryCommandInput } from '@aws-sdk/lib-dynamodb';
import type { CauseReport, Item, TraceId } from '@btm/shared';

export function traceQueryInput(
  tableName: string,
  traceId: TraceId,
  startKey?: Record<string, unknown>,
): QueryCommandInput {
  throw new Error('not implemented');
}

export async function loadTraceItems(traceId: TraceId): Promise<Item[]> {
  throw new Error('not implemented');
}

export function analysisItemOf(report: CauseReport, expiresAt: number, nowEpochMs: number): Item {
  throw new Error('not implemented');
}

export async function putAnalysis(
  report: CauseReport,
  expiresAt: number,
  nowEpochMs: number,
): Promise<void> {
  throw new Error('not implemented');
}
