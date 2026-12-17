import type { CauseReport, Capsule, Episode, Item, SpanId, TraceId } from '../../src/types.ts';

function bytesOf(json: string): number {
  return new TextEncoder().encode(json).length;
}

/** A BT1 item (CONTRACTS 6.2) for the capsule; hiddenAfter only when it is not null. */
export function capItem(c: Capsule): Item {
  const json = JSON.stringify(c);
  return {
    pk: `TRACE#${c.traceId}`,
    sk: `CAP#${c.spanId}`,
    type: 'CAP',
    status: c.status,
    createdAt: c.createdAt,
    expiresAt: c.expiresAt,
    bytes: bytesOf(json),
    json,
    ...(c.hiddenAfter === null ? {} : { hiddenAfter: c.hiddenAfter }),
  };
}

/** A BT2 item. */
export function episodeItem(traceId: TraceId, e: Episode, expiresAt: number): Item {
  const json = JSON.stringify(e);
  return { pk: `TRACE#${traceId}`, sk: 'EPISODE', type: 'EPISODE', createdAt: '2026-12-17T14:31:40.000Z', expiresAt, bytes: bytesOf(json), json };
}

/** A BT3 item for the capsule with this span. */
export function analysisItem(traceId: TraceId, spanId: SpanId, r: CauseReport, expiresAt: number): Item {
  const json = JSON.stringify(r);
  return {
    pk: `TRACE#${traceId}`,
    sk: `ANALYSIS#${spanId}`,
    type: 'ANALYSIS',
    createdAt: r.createdAt,
    verdict: r.verdict,
    expiresAt,
    bytes: bytesOf(json),
    json,
  };
}

/** A BT4 item. */
export function reportItem(traceId: TraceId, expiresAt: number): Item {
  return { pk: `TRACE#${traceId}`, sk: 'REPORT', type: 'REPORT', createdAt: '2026-12-17T14:35:00.000Z', expiresAt };
}
