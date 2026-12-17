import {
  FLAG_CODE_RE,
  HEADER_REF,
  HEADER_TRACEPARENT,
  TRIGGER_DEDUPE_MS,
  formatTraceparent,
  isTraceId,
} from '@btm/shared';
import type { RequestStep, SpanId, TraceId } from '@btm/shared';
import { newSpanId, newTraceId } from './ids.ts';

export interface FetchHost { fetch: typeof fetch }
export interface WrapOptions {
  pageOrigin: string;
  endpoint: string;
  now: () => number;
  onRequest: (step: RequestStep, traceId: TraceId, flagCode: string | null) => void;
}

const PLAIN_SEGMENT_RE = /^[a-z-]+$/;

export function shouldNotify(lastNotifiedAt: number | null, now: number): boolean {
  return lastNotifiedAt === null || now - lastNotifiedAt >= TRIGGER_DEDUPE_MS;
}

export function flagCodeOf(status: number, bodyText: string): string | null {
  if (status < 400 || status > 499) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(bodyText) as unknown;
  } catch {
    return null;
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null;
  const code = (parsed as Record<string, unknown>).code;
  return typeof code === 'string' && FLAG_CODE_RE.test(code) ? code : null;
}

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
    ref: isTraceId(refHeader) ? refHeader : null,
  };
}

/** The RequestInit members fetch reads. They are read with a normal property get, so inherited fields and getters are kept, as native fetch keeps them. */
const INIT_KEYS = [
  'body',
  'cache',
  'credentials',
  'duplex',
  'integrity',
  'keepalive',
  'method',
  'mode',
  'priority',
  'redirect',
  'referrer',
  'referrerPolicy',
  'signal',
  'window',
] as const;

/** Rule 4: the other fields of init, and the new headers. */
function initWithHeaders(init: RequestInit | undefined, headers: Headers): RequestInit {
  const source = (init ?? {}) as Record<string, unknown>;
  const out: Record<string, unknown> = { ...source };
  for (const key of INIT_KEYS) {
    const value = source[key];
    if (value !== undefined) out[key] = value;
  }
  out.headers = headers;
  return out;
}

const wrappedHosts = new WeakSet<FetchHost>();

/** Rule 4: wraps host.fetch once per host. Only traced requests get a traceparent header and a step. */
export function installFetchWrapper(host: FetchHost, options: WrapOptions): void {
  if (wrappedHosts.has(host)) return;
  wrappedHosts.add(host);
  // Bound once, so the browser's fetch is always called with window as `this`.
  const original = host.fetch.bind(host);

  const record = (
    method: string,
    path: string,
    status: number,
    startT: number,
    spanId: SpanId,
    refHeader: string | null,
    traceId: TraceId,
    flagCode: string | null,
  ): void => {
    const endT = options.now();
    try {
      options.onRequest(requestStepOf(method, path, status, startT, endT, spanId, refHeader), traceId, flagCode);
    } catch {
      // Recording is best effort: it never changes the page's fetch.
    }
  };

  host.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    // Only a string or a URL is ever traced; a Request (or any other value) goes to the original fetch as is.
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : null;
    if (url === null || !shouldTrace(url, options.pageOrigin, options.endpoint)) return original(input, init);

    const traceId = newTraceId();
    const spanId = newSpanId();
    const method = init?.method ?? 'GET';
    const path = new URL(url, options.pageOrigin).pathname;
    const startT = options.now();
    let response: Response;
    try {
      // Inside the try, so a header that native fetch rejects is a rejection with a status 0 step, never a throw at the call.
      const headers = new Headers(init?.headers);
      headers.set(HEADER_TRACEPARENT, formatTraceparent(traceId, spanId));
      response = await original(input, initWithHeaders(init, headers));
    } catch (err) {
      record(method, path, 0, startT, spanId, null, traceId, null);
      throw err;
    }

    if (response.status >= 400 && response.status <= 499) {
      void response
        .clone()
        .text()
        .then((text) => {
          record(method, path, response.status, startT, spanId, response.headers.get(HEADER_REF), traceId, flagCodeOf(response.status, text));
        })
        .catch(() => {
          record(method, path, response.status, startT, spanId, response.headers.get(HEADER_REF), traceId, null);
        });
    } else {
      record(method, path, response.status, startT, spanId, response.headers.get(HEADER_REF), traceId, null);
    }
    return response;
  };
}
