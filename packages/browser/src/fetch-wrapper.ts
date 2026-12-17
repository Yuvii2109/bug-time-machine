import { HEADER_REF, HEADER_TRACEPARENT, formatTraceparent, isTraceId } from '@btm/shared';
import type { RequestStep, SpanId, TraceId } from '@btm/shared';
import { newSpanId, newTraceId } from './ids.ts';

export interface FetchHost { fetch: typeof fetch }
export interface WrapOptions {
  pageOrigin: string;
  endpoint: string;
  now: () => number;
  onRequest: (step: RequestStep, traceId: TraceId) => void;
}

const wrappedHosts = new WeakSet<FetchHost>();

export function routeTemplateOf(path: string): string {
  return path
    .split('/')
    .map((segment) => (segment === '' || /^[a-z-]+$/.test(segment) ? segment : ':param'))
    .join('/');
}

export function shouldTrace(url: string, pageOrigin: string, endpoint: string): boolean {
  const u = new URL(url, pageOrigin);
  return u.origin === pageOrigin && u.pathname.startsWith('/api/') && !u.pathname.startsWith(`${endpoint}/`);
}

export function requestStepOf(
  method: string,
  path: string,
  status: number,
  startT: number,
  endT: number,
  spanId: SpanId,
  refHeader: string | null,
): RequestStep {
  return {
    kind: 'request',
    t: startT,
    method: method.toUpperCase(),
    route: routeTemplateOf(path),
    status,
    ms: endT - startT,
    spanId,
    ref: refHeader !== null && isTraceId(refHeader) ? refHeader : null,
  };
}

export function installFetchWrapper(host: FetchHost, options: WrapOptions): void {
  if (wrappedHosts.has(host)) return;
  wrappedHosts.add(host);
  const originalFetch = host.fetch.bind(host);

  host.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    if (typeof input !== 'string' || !shouldTrace(input, options.pageOrigin, options.endpoint)) {
      return originalFetch(input, init);
    }
    const u = new URL(input, options.pageOrigin);
    const traceId = newTraceId();
    const spanId = newSpanId();
    const headers = new Headers(init?.headers);
    headers.set(HEADER_TRACEPARENT, formatTraceparent(traceId, spanId));
    const method = init?.method ?? 'GET';
    const startT = options.now();
    try {
      const res = await originalFetch(input, { ...init, headers });
      const endT = options.now();
      options.onRequest(
        requestStepOf(method, u.pathname, res.status, startT, endT, spanId, res.headers.get(HEADER_REF)),
        traceId,
      );
      return res;
    } catch (err) {
      const endT = options.now();
      options.onRequest(requestStepOf(method, u.pathname, 0, startT, endT, spanId, null), traceId);
      throw err;
    }
  };
}
