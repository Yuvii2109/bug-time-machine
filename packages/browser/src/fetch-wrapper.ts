import { isTraceId } from '@btm/shared';
import type { RequestStep, SpanId, TraceId } from '@btm/shared';

export interface FetchHost { fetch: typeof fetch }
export interface WrapOptions { pageOrigin: string; endpoint: string; now: () => number; onRequest: (step: RequestStep, traceId: TraceId) => void }

const PLAIN_SEGMENT_RE = /^[a-z-]+$/;

/** Rule 1: every non-empty segment that is not plain lowercase letters and dashes becomes ":param". */
export function routeTemplateOf(path: string): string {
  return path
    .split('/')
    .map((segment) => (segment === '' || PLAIN_SEGMENT_RE.test(segment) ? segment : ':param'))
    .join('/');
}

/** Rule 2 (B2): same origin, under /api/, and not BTM's own endpoint. A URL that does not parse is never traced. */
export function shouldTrace(url: string, pageOrigin: string, endpoint: string): boolean {
  let u: URL;
  try {
    u = new URL(url, pageOrigin);
  } catch {
    return false;
  }
  return u.origin === pageOrigin && u.pathname.startsWith('/api/') && !u.pathname.startsWith(`${endpoint}/`);
}

/** Rule 3 (B3): keys in this order; ref only when the header is a valid trace id. */
export function requestStepOf(method: string, path: string, status: number, startT: number, endT: number, spanId: SpanId, refHeader: string | null): RequestStep {
  return {
    kind: 'request',
    t: startT,
    method: method.toUpperCase(),
    route: routeTemplateOf(path),
    status,
    ms: endT - startT,
    spanId,
    ref: isTraceId(refHeader) ? refHeader : null,
  };
}

export function installFetchWrapper(host: FetchHost, options: WrapOptions): void {
  throw new Error('not implemented');
}
