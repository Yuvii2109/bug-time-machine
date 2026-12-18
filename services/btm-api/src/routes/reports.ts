import { PutCommand } from '@aws-sdk/lib-dynamodb';
import { btmDocumentClient, capItemOf } from '@btm/node';
import { AppError, CAPSULE_TTL_SECONDS, isTraceId, jsonResult, readJsonBody } from '@btm/shared';
import type { Capsule, HttpApiEvent, HttpResult, Item, TraceId } from '@btm/shared';
import { queryTrace } from '../store.ts';

/** CONTRACTS 5.3.12: a ReportRequest is at most 256 bytes. */
const REPORT_MAX_BYTES = 256;

export type ReportPlan =
  | { kind: 'not-reportable' }
  | { kind: 'already-reported'; ref: TraceId }
  | { kind: 'report'; ref: TraceId; capItem: Item; reportItem: Item };

interface Candidate {
  item: Item;
  capsule: Capsule;
  status: 'pending' | 'reported';
  createdAt: string;
  sk: string;
}

/** A CAP item whose json parses to an object, still reportable at nowSec (5.3.12 step 3), else null. */
function candidateOf(item: Item, nowSec: number): Candidate | null {
  const { type, status, expiresAt, hiddenAfter, json, createdAt, sk } = item;
  if (type !== 'CAP' || typeof json !== 'string') return null;
  if (status !== 'pending' && status !== 'reported') return null;
  if (typeof expiresAt !== 'number' || expiresAt <= nowSec) return null;
  if (status === 'pending' && (typeof hiddenAfter !== 'number' || hiddenAfter <= nowSec)) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    return null;
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null;
  return { item, capsule: parsed as Capsule, status, createdAt: typeof createdAt === 'string' ? createdAt : '', sk: typeof sk === 'string' ? sk : '' };
}

/** Newest first: createdAt descending, then sk descending (plain string order; both are ASCII). */
function newestFirst(a: Candidate, b: Candidate): number {
  if (a.createdAt !== b.createdAt) return a.createdAt < b.createdAt ? 1 : -1;
  if (a.sk !== b.sk) return a.sk < b.sk ? 1 : -1;
  return 0;
}

/** CONTRACTS 5.3.12 steps 3 to 5, pure: what the report does to these items at nowEpochMs. */
export function reportPlan(items: readonly Item[], nowEpochMs: number): ReportPlan {
  const nowSec = Math.floor(nowEpochMs / 1000);
  const newest = items
    .map((item) => candidateOf(item, nowSec))
    .filter((candidate) => candidate !== null)
    .sort(newestFirst)[0];
  if (newest === undefined) return { kind: 'not-reportable' };
  const ref = newest.capsule.traceId;
  if (newest.status === 'reported') return { kind: 'already-reported', ref };
  const expiresAt = nowSec + CAPSULE_TTL_SECONDS;
  const capItem = capItemOf({ ...newest.capsule, status: 'reported', hiddenAfter: null, expiresAt });
  const reportItem: Item = { pk: newest.item.pk ?? `TRACE#${ref}`, sk: 'REPORT', type: 'REPORT', createdAt: new Date(nowEpochMs).toISOString(), expiresAt };
  return { kind: 'report', ref, capItem, reportItem };
}

/** CONTRACTS 5.3.12: POST /api/btm/reports. Throws AppError for a 4xx; the handler turns it into its body. */
export async function postReport(event: HttpApiEvent, nowEpochMs: number): Promise<HttpResult> {
  const body = readJsonBody(event, REPORT_MAX_BYTES);
  const traceId = typeof body === 'object' && body !== null && !Array.isArray(body) ? body.traceId : undefined;
  if (!isTraceId(traceId)) throw new AppError('BAD_ID', 400);
  const plan = reportPlan(await queryTrace(traceId), nowEpochMs);
  if (plan.kind === 'not-reportable') throw new AppError('NOT_REPORTABLE', 404);
  if (plan.kind === 'report') {
    // Re-put the capsule (BT1), then the REPORT item (BT4); no condition (6.2).
    const doc = btmDocumentClient();
    await doc.send(new PutCommand({ TableName: process.env.BTM_TABLE, Item: plan.capItem }));
    await doc.send(new PutCommand({ TableName: process.env.BTM_TABLE, Item: plan.reportItem }));
  }
  return jsonResult(201, { ref: plan.ref });
}
