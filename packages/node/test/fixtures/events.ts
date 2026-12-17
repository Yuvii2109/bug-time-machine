import type { HttpApiEvent, RouteKey } from '@btm/shared';

export const HERO_TRACEPARENT = '00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01';

export function appEvent(routeKey: RouteKey, body: string | undefined, headers?: Record<string, string>): HttpApiEvent {
  const [method = '', rawPath = ''] = routeKey.split(' ');
  return {
    version: '2.0',
    routeKey,
    rawPath,
    rawQueryString: '',
    headers: { 'content-type': 'application/json', traceparent: HERO_TRACEPARENT, ...headers },
    body,
    isBase64Encoded: false,
    requestContext: { routeKey, requestId: 'test-1', timeEpoch: 1797517800000, http: { method, path: rawPath } },
  };
}
