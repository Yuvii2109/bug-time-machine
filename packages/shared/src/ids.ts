import type { SpanId, TraceId } from './types.ts';

export function randomHex(bytes: number): string {
  throw new Error('not implemented');
}

export function isTraceId(value: unknown): value is TraceId {
  throw new Error('not implemented');
}

export function isSpanId(value: unknown): value is SpanId {
  throw new Error('not implemented');
}

export function parseTraceparent(header: string | undefined): { traceId: TraceId; spanId: SpanId } | null {
  throw new Error('not implemented');
}

export function formatTraceparent(traceId: TraceId, spanId: SpanId): string {
  throw new Error('not implemented');
}
