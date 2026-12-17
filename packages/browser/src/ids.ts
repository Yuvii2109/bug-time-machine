import { randomHex } from '@btm/shared';
import type { SpanId, TraceId } from '@btm/shared';

export function newTraceId(): TraceId {
  return randomHex(16);
}

export function newSpanId(): SpanId {
  return randomHex(8);
}

export function newTabId(): string {
  return randomHex(8);
}
