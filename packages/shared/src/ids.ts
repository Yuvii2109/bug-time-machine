import { SPAN_ID_RE, TRACE_ID_RE, TRACEPARENT_RE } from './constants.ts';
import type { SpanId, TraceId } from './types.ts';

const ALL_ZEROS_RE = /^0+$/;

export function randomHex(bytes: number): string {
  if (bytes <= 0) return '';
  for (;;) {
    const buf = new Uint8Array(bytes);
    globalThis.crypto.getRandomValues(buf);
    const hex = Array.from(buf, (b) => b.toString(16).padStart(2, '0')).join('');
    if (!ALL_ZEROS_RE.test(hex)) return hex;
  }
}

export function isTraceId(value: unknown): value is TraceId {
  return typeof value === 'string' && TRACE_ID_RE.test(value) && !ALL_ZEROS_RE.test(value);
}

export function isSpanId(value: unknown): value is SpanId {
  return typeof value === 'string' && SPAN_ID_RE.test(value) && !ALL_ZEROS_RE.test(value);
}

export function parseTraceparent(header: string | undefined): { traceId: TraceId; spanId: SpanId } | null {
  if (header === undefined) return null;
  const match = TRACEPARENT_RE.exec(header);
  const traceId = match?.[1];
  const spanId = match?.[2];
  if (traceId === undefined || spanId === undefined) return null;
  if (ALL_ZEROS_RE.test(traceId) || ALL_ZEROS_RE.test(spanId)) return null;
  return { traceId, spanId };
}

export function formatTraceparent(traceId: TraceId, spanId: SpanId): string {
  return `00-${traceId}-${spanId}-01`;
}
