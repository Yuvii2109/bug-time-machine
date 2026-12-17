import type { Capsule, HttpApiEvent, ReplayBlock } from '@btm/shared';

export function eventFromCapsule(capsule: Capsule): HttpApiEvent {
  const event: HttpApiEvent = {
    version: '2.0',
    routeKey: capsule.request.routeKey,
    rawPath: capsule.request.rawPath,
    rawQueryString: '',
    headers: { ...capsule.request.headers },
    pathParameters: { ...capsule.request.pathParameters },
    isBase64Encoded: false,
    requestContext: {
      routeKey: capsule.request.routeKey,
      requestId: `replay-${capsule.spanId}`,
      timeEpoch: capsule.instant.timeEpoch,
      http: {
        method: capsule.request.method,
        path: capsule.request.rawPath,
      },
    },
  };
  if (capsule.request.body !== null) {
    event.body = JSON.stringify(capsule.request.body);
  }
  return event;
}

export function replayBlockOf(capsule: Capsule): ReplayBlock {
  return {
    v: 1,
    ref: capsule.ref,
    signature: capsule.signature,
    gitSha: capsule.gitSha,
    instant: capsule.instant,
    dbTape: capsule.dbTape,
    probes: capsule.probes,
    expectation: capsule.expectation,
  };
}
