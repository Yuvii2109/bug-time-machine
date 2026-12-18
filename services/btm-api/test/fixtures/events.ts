import type { CauseReport, Capsule, Episode, HttpApiEvent, Item, PlaygroundCard, RouteKey, SpanId, TraceId } from '@btm/shared';
import type { BtmStore } from '../../src/store.ts';

export function ev(routeKey: RouteKey, body?: string, id?: string): HttpApiEvent {
  const [method = '', template = ''] = routeKey.split(' ');
  const rawPath = template.replace('{id}', id ?? '');
  return {
    version: '2.0',
    routeKey,
    rawPath,
    rawQueryString: '',
    headers: { 'content-type': 'text/plain;charset=UTF-8' },
    pathParameters: id ? { id } : {},
    body,
    isBase64Encoded: false,
    requestContext: { routeKey, requestId: 'test-1', timeEpoch: 1797517900000, http: { method, path: rawPath } },
  };
}

export interface FakeStoreAnswers {
  queryTrace?: Item[];
  takeSlot?: boolean;
  deleteTrace?: number;
  isPinned?: boolean;
  listPins?: PlaygroundCard[];
}
export interface FakeStore extends BtmStore {
  calls: {
    queryTrace: unknown[][];
    putEpisode: unknown[][];
    deleteTrace: unknown[][];
    isPinned: unknown[][];
    listPins: unknown[][];
    takeSlot: unknown[][];
  };
}

/** A BtmStore whose methods record their arguments and return the given answers. */
export function fakeStore(over: FakeStoreAnswers = {}): FakeStore {
  const calls: FakeStore['calls'] = {
    queryTrace: [],
    putEpisode: [],
    deleteTrace: [],
    isPinned: [],
    listPins: [],
    takeSlot: [],
  };
  return {
    calls,
    queryTrace: (...args) => {
      calls.queryTrace.push(args);
      return Promise.resolve(over.queryTrace ?? []);
    },
    putEpisode: (...args) => {
      calls.putEpisode.push(args);
      return Promise.resolve();
    },
    deleteTrace: (...args) => {
      calls.deleteTrace.push(args);
      return Promise.resolve(over.deleteTrace ?? 0);
    },
    isPinned: (...args) => {
      calls.isPinned.push(args);
      return Promise.resolve(over.isPinned ?? false);
    },
    listPins: (...args) => {
      calls.listPins.push(args);
      return Promise.resolve(over.listPins ?? []);
    },
    takeSlot: (...args) => {
      calls.takeSlot.push(args);
      return Promise.resolve(over.takeSlot ?? true);
    },
  };
}

function bytesOf(json: string): number {
  return new TextEncoder().encode(json).length;
}

// Copied from packages/shared/test/fixtures/items.ts (a test cannot import another package's test files, CONTRACTS 1.5).
export function capItem(c: Capsule): Item {
  const json = JSON.stringify(c);
  return {
    pk: `TRACE#${c.traceId}`,
    sk: `CAP#${c.spanId}`,
    type: 'CAP',
    status: c.status,
    createdAt: c.createdAt,
    expiresAt: c.expiresAt,
    bytes: bytesOf(json),
    json,
    ...(c.hiddenAfter === null ? {} : { hiddenAfter: c.hiddenAfter }),
  };
}

export function episodeItem(traceId: TraceId, e: Episode, expiresAt: number): Item {
  const json = JSON.stringify(e);
  return { pk: `TRACE#${traceId}`, sk: 'EPISODE', type: 'EPISODE', createdAt: '2026-12-17T14:31:40.000Z', expiresAt, bytes: bytesOf(json), json };
}

export function analysisItem(traceId: TraceId, spanId: SpanId, r: CauseReport, expiresAt: number): Item {
  const json = JSON.stringify(r);
  return {
    pk: `TRACE#${traceId}`,
    sk: `ANALYSIS#${spanId}`,
    type: 'ANALYSIS',
    createdAt: r.createdAt,
    verdict: r.verdict,
    expiresAt,
    bytes: bytesOf(json),
    json,
  };
}

export function reportItem(traceId: TraceId, expiresAt: number): Item {
  return { pk: `TRACE#${traceId}`, sk: 'REPORT', type: 'REPORT', createdAt: '2026-12-17T14:35:00.000Z', expiresAt };
}
