import type { RequestStep, SpanId, TraceId } from '@btm/shared';

export interface FetchHost { fetch: typeof fetch }
export interface WrapOptions { pageOrigin: string; endpoint: string; now: () => number; onRequest: (step: RequestStep, traceId: TraceId) => void }

export function routeTemplateOf(path: string): string {
  throw new Error('not implemented');
}

export function shouldTrace(url: string, pageOrigin: string, endpoint: string): boolean {
  throw new Error('not implemented');
}

export function requestStepOf(method: string, path: string, status: number, startT: number, endT: number, spanId: SpanId, refHeader: string | null): RequestStep {
  throw new Error('not implemented');
}

export function installFetchWrapper(host: FetchHost, options: WrapOptions): void {
  throw new Error('not implemented');
}
