import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { BedrockWording, CauseReport, Capsule, HttpApiEvent, Item } from '@btm/shared';
import { capItemOf, safeHandler } from '@btm/node';
import { createAnalyzeHandler, type AnalyzeDeps } from '../src/route.ts';
import { analysisItemOf } from '../src/store.ts';

const ref = '4bf92f3577b34da6a3ce929d0e0e4736';
const now = 1797517900000;

function readCapsule(): Capsule {
  return JSON.parse(
    readFileSync(import.meta.dirname + '/../../../fixtures/capsules/hero.sample.json', 'utf8'),
  ) as Capsule;
}

function readReport(): CauseReport {
  return JSON.parse(
    readFileSync(import.meta.dirname + '/../../../fixtures/reports/hero.sample.json', 'utf8'),
  ) as CauseReport;
}

function eventOf(id: string, routeKey = 'POST /api/btm/tickets/{id}/analyze'): HttpApiEvent {
  return {
    version: '2.0',
    routeKey,
    rawPath: `/api/btm/tickets/${id}/analyze`,
    rawQueryString: '',
    headers: {},
    pathParameters: { id },
    isBase64Encoded: false,
    requestContext: {
      routeKey,
      requestId: 'test-1',
      timeEpoch: now,
      http: { method: 'POST', path: `/api/btm/tickets/${id}/analyze` },
    },
  };
}

function deps(
  items: Item[],
  slot: boolean,
  report: CauseReport,
  loadCalls: string[] = [],
  slotCalls: Array<['analyses', number]> = [],
  analysisCalls: Capsule[] = [],
  putCalls: Array<[CauseReport, number, number]> = [],
): AnalyzeDeps {
  return {
    loadTraceItems: (id) => {
      loadCalls.push(id);
      return Promise.resolve(items);
    },
    putAnalysis: (value, expiresAt, nowEpochMs) => {
      putCalls.push([value, expiresAt, nowEpochMs]);
      return Promise.resolve();
    },
    takeDailySlot: (kind, nowEpochMs) => {
      slotCalls.push([kind, nowEpochMs]);
      return Promise.resolve(slot);
    },
    runAnalysis: (capsule) => {
      analysisCalls.push(capsule);
      return Promise.resolve(report);
    },
    word: null,
    nowEpochMs: () => now,
  };
}

test('AZ1', async () => {
  const loadCalls: string[] = [];
  await assert.rejects(createAnalyzeHandler(deps([], true, readReport(), loadCalls))(eventOf('XYZ')), (error: unknown) =>
    typeof error === 'object'
      && error !== null
      && 'code' in error
      && error.code === 'BAD_ID'
      && 'status' in error
      && error.status === 400,
  );
  assert.equal(loadCalls.length, 0);
});

test('AZ2', async () => {
  await assert.rejects(
    createAnalyzeHandler(deps([], true, readReport()))(eventOf(ref)),
    (error: unknown) =>
      typeof error === 'object'
      && error !== null
      && 'code' in error
      && error.code === 'NO_SUCH_TICKET'
      && 'status' in error
      && error.status === 404,
  );
});

test('AZ3', async () => {
  const capsule = readCapsule();
  const report = readReport();
  const cap = capItemOf(capsule);
  const analysis = analysisItemOf(report, 1798122600, now);
  const slotCalls: Array<['analyses', number]> = [];
  const analysisCalls: Capsule[] = [];
  const putCalls: Array<[CauseReport, number, number]> = [];
  const response = await createAnalyzeHandler(
    deps([cap, analysis], true, report, [], slotCalls, analysisCalls, putCalls),
  )(eventOf(ref));
  assert.equal(response.statusCode, 200);
  assert.equal(response.headers?.['x-btm-cache'], 'hit');
  assert.deepEqual(JSON.parse(response.body), report);
  assert.equal(slotCalls.length, 0);
  assert.equal(analysisCalls.length, 0);
  assert.equal(putCalls.length, 0);
});

test('AZ4', async () => {
  const capsule = readCapsule();
  const runCalls: Capsule[] = [];
  await assert.rejects(
    createAnalyzeHandler(deps([capItemOf(capsule)], false, readReport(), [], [], runCalls))(eventOf(ref)),
    (error: unknown) =>
      typeof error === 'object'
      && error !== null
      && 'code' in error
      && error.code === 'DEMO_QUOTA'
      && 'status' in error
      && error.status === 429,
  );
  assert.equal(runCalls.length, 0);
});

test('AZ5', async () => {
  const capsule = readCapsule();
  const report = readReport();
  const slotCalls: Array<['analyses', number]> = [];
  const runCalls: Capsule[] = [];
  const putCalls: Array<[CauseReport, number, number]> = [];
  const response = await createAnalyzeHandler(
    deps([capItemOf(capsule)], true, report, [], slotCalls, runCalls, putCalls),
  )(eventOf(ref));
  assert.equal(response.statusCode, 200);
  assert.equal(response.headers?.['x-btm-cache'], 'miss');
  assert.deepEqual(JSON.parse(response.body), report);
  assert.deepEqual(slotCalls, [['analyses', now]]);
  assert.deepEqual(runCalls, [capsule]);
  assert.deepEqual(putCalls, [[report, 1798122600, now]]);
});

test('AZ6', async () => {
  await assert.rejects(
    createAnalyzeHandler(deps([], true, readReport()))(eventOf(ref, 'GET /api/btm/playground')),
    (error: unknown) =>
      typeof error === 'object'
      && error !== null
      && 'code' in error
      && error.code === 'NOT_FOUND'
      && 'status' in error
      && error.status === 404,
  );
});

test('AZ7', async () => {
  const capsule = readCapsule();
  const failingDeps = deps([capItemOf(capsule)], true, readReport());
  failingDeps.loadTraceItems = () => Promise.reject(new Error('boom'));
  const handler = safeHandler('AnalyzeFn', createAnalyzeHandler(failingDeps));
  assert.deepEqual(await handler(eventOf(ref), { awsRequestId: 'test-1', functionName: 'AnalyzeFn' }), {
    statusCode: 500,
    headers: { 'content-type': 'application/json; charset=utf-8' },
    body: '{"message":"Something went wrong"}',
  });

  test('AZ8', async () => {
    const capsule = readCapsule();
    const H = readReport();
    assert.ok(H.wording !== null);
    const W: BedrockWording = H.wording;
    const putCalls: Array<[CauseReport, number, number]> = [];
    let wordCalls = 0;
    const wordingDeps = deps(
      [capItemOf(capsule)],
      true,
      { ...H, wording: null },
      [],
      [],
      [],
      putCalls,
    );
    wordingDeps.word = () => {
      wordCalls += 1;
      return Promise.resolve(W);
    };
    const response = await createAnalyzeHandler(wordingDeps)(eventOf(ref));
    const body = JSON.parse(response.body) as { wording: BedrockWording | null };
    assert.equal(wordCalls, 1);
    assert.deepEqual(body.wording, W);
    assert.equal(putCalls[0]?.[0].wording, W);
  });

  test('AZ9', async () => {
    const capsule = readCapsule();
    const H = readReport();
    assert.ok(H.wording !== null);
    const W: BedrockWording = H.wording;
    let wordCalls = 0;
    const wordingDeps = deps(
      [capItemOf(capsule)],
      true,
      { ...H, verdict: 'needs-real-value', wording: null },
    );
    wordingDeps.word = () => {
      wordCalls += 1;
      return Promise.resolve(W);
    };
    const response = await createAnalyzeHandler(wordingDeps)(eventOf(ref));
    const body = JSON.parse(response.body) as { wording: BedrockWording | null };
    assert.equal(wordCalls, 0);
    assert.equal(body.wording, null);
  });
});
