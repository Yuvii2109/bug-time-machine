import type { HttpApiEvent, HttpResult, Item, TraceId } from '@btm/shared';

export type ReportPlan =
  | { kind: 'not-reportable' }
  | { kind: 'already-reported'; ref: TraceId }
  | { kind: 'report'; ref: TraceId; capItem: Item; reportItem: Item };

export function reportPlan(items: readonly Item[], nowEpochMs: number): ReportPlan {
  throw new Error('not implemented');
}

export function postReport(event: HttpApiEvent, nowEpochMs: number): Promise<HttpResult> {
  throw new Error('not implemented');
}
