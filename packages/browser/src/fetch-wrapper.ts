import { FLAG_CODE_RE, HEADER_REF, HEADER_TRACEPARENT, TRIGGER_DEDUPE_MS, formatTraceparent, isTraceId } from '@btm/shared';
import type { RequestStep, SpanId, TraceId } from '@btm/shared';
import { newSpanId, newTraceId } from './ids.ts';

export interface FetchHost { fetch: typeof fetch }
export interface WrapOptions { pageOrigin: string; endpoint: string; now: () => number; onRequest: (step: RequestStep, traceId: TraceId, flagCode: string | null) => void }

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

/** The RequestInit members fetch reads. They are read with a normal property get, so inherited fields and getters are kept, as native fetch keeps them. */
const INIT_KEYS = ['body', 'cache', 'credentials', 'duplex', 'integrity', 'keepalive', 'method', 'mode', 'priority', 'redirect', 'referrer', 'referrerPolicy', 'signal', 'window'] as const;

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

  const notify = (step: RequestStep, traceId: TraceId, flagCode: string | null): void => {
    try {
      options.onRequest(step, traceId, flagCode);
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
      notify(requestStepOf(method, path, 0, startT, options.now(), spanId, null), traceId, null);
      throw err;
    }
    const step = requestStepOf(method, path, response.status, startT, options.now(), spanId, response.headers.get(HEADER_REF));
    if (response.status < 400 || response.status > 499) {
      notify(step, traceId, null);
      return response;
    }
    // Rule 10 (B12a): the page gets the response at once; a clone's body is read in the background for the flag code.
    // A clone or read that fails pushes no flag step, and the request step and the capture still run.
    let bodyText: Promise<string>;
    try {
      bodyText = response.clone().text();
    } catch {
      bodyText = Promise.reject(new Error('body not readable'));
    }
    bodyText.then(
      (text) => notify(step, traceId, flagCodeOf(response.status, text)),
      () => notify(step, traceId, null),
    );
    return response;
  };
}

/** Rule 6 (B4): at most one onCapture per TRIGGER_DEDUPE_MS. */
export function shouldNotify(lastNotifiedAt: number | null, now: number): boolean {
  return lastNotifiedAt === null || now - lastNotifiedAt >= TRIGGER_DEDUPE_MS;
}

/** Rule 10 (B12a): the body's code for a 4xx whose JSON object body has a code FLAG_CODE_RE accepts; else null. */
export function flagCodeOf(status: number, bodyText: string): string | null {
  if (status < 400 || status > 499) return null;
  let body: unknown;
  try {
    body = JSON.parse(bodyText);
  } catch {
    return null;
  }
  if (typeof body !== 'object' || body === null) return null;
  const code = (body as Record<string, unknown>).code;
  return typeof code === 'string' && FLAG_CODE_RE.test(code) ? code : null;
}
