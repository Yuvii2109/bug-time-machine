import { test } from 'node:test';
import type { TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { fakeCapsule } from '@btm/replay';
import { AppError, HEADER_TRACEPARENT, TRACE_ID_RE, fingerprint, jsonResult } from '@btm/shared';
import type { AppHandler, BtmCrashLine, Capsule, ExpectationContext, HttpApiEvent, HttpResult, LambdaContextLike, RawCapture, ReplayBlock, WithTimeMachineOptions } from '@btm/shared';
import { createWithTimeMachine } from '../src/with-time-machine.ts';
import type { TimeMachineDeps } from '../src/with-time-machine.ts';
import { HERO_TRACEPARENT, appEvent } from './fixtures/events.ts';

type Write = (chunk: string | Uint8Array, ...rest: unknown[]) => boolean;
const LAMBDA_CONTEXT: LambdaContextLike = { awsRequestId: 'test-1', functionName: 'AppFn' };
const HERO_TRACE_ID = '4bf92f3577b34da6a3ce929d0e0e4736';
const HERO_EMAIL = 'Tanvi.Rathod@Outlook.com';
const HERO_BODY = '{"email":"Tanvi.Rathod@Outlook.com"}';
const TEST_USER_BODY = '{"email":"Test.User@Example.com"}';
const H3_BODY = '{"code":"NO_SUCH_ID","message":"No account with this email"}';
const HERO_FINGERPRINTS = { 'request.body.email': '‹email: 24 chars · 3 capitals›' };
const OPTS: WithTimeMachineOptions = {
  app: 'darwaza',
  captureCodes: ['NO_SUCH_ID'],
  tables: { AppTable: 'btm-yuvraj-app' },
  valueKinds: { email: 'email' },
};
const REPLAY_BLOCK: ReplayBlock = {
  v: 1,
  ref: '4bf92f3577b34da6a3ce929d0e0e4736',
  signature: 'HTTP_502 @ unknown',
  gitSha: 'unknown',
  instant: { timeEpoch: 1797517800000, tz: ':UTC' },
  dbTape: [],
  probes: [],
  expectation: null,
};

interface Recorded { raws: RawCapture[]; capsules: Capsule[] }

function fakeDeps(reason: BtmCrashLine['reason']): { deps: TimeMachineDeps; recorded: Recorded } {
  const recorded: Recorded = { raws: [], capsules: [] };
  const deps: TimeMachineDeps = {
    runProbes: () => Promise.resolve([]),
    fakeCapsule: (raw, options) => {
      recorded.raws.push(raw);
      return fakeCapsule(raw, options);
    },
    writeCapsule: (capsule) => {
      recorded.capsules.push(capsule);
      return Promise.resolve(reason);
    },
    randomKey: () => new Uint8Array(32),
    nowEpochMs: () => 1797517800000,
  };
  return { deps, recorded };
}

function captureBtmLines(t: TestContext): string[] {
  const lines: string[] = [];
  const original = process.stdout.write.bind(process.stdout) as Write;
  t.mock.method(process.stdout, 'write', (chunk: string | Uint8Array, ...rest: unknown[]): boolean => {
    if (typeof chunk === 'string' && chunk.startsWith('{"tag":"BTM_')) {
      lines.push(chunk);
      return true;
    }
    return original(chunk, ...rest);
  });
  return lines;
}

function run(app: AppHandler, event: HttpApiEvent, reason: BtmCrashLine['reason'] = 'stored'): Promise<HttpResult> {
  return createWithTimeMachine(fakeDeps(reason).deps)(app, OPTS)(event, LAMBDA_CONTEXT);
}

function btmHeaders(res: HttpResult): string[] {
  return Object.keys(res.headers ?? {}).filter((name) => name.startsWith('x-btm-'));
}

function runWith(deps: TimeMachineDeps, app: AppHandler, event: HttpApiEvent): Promise<HttpResult> {
  return createWithTimeMachine(deps)(app, OPTS)(event, LAMBDA_CONTEXT);
}

/** The x-btm-* headers of a response, with their values. */
function btmHeaderValues(res: HttpResult): Record<string, string> {
  return Object.fromEntries(Object.entries(res.headers ?? {}).filter(([name]) => name.startsWith('x-btm-')));
}

/** The only captured line, parsed; it must be a BTM_CRASH line. */
function onlyCrashLine(lines: readonly string[]): BtmCrashLine {
  assert.equal(lines.length, 1);
  const line = JSON.parse(lines[0] ?? '') as BtmCrashLine;
  assert.equal(line.tag, 'BTM_CRASH');
  return line;
}

/** The exact chunk writeLogLine writes for this line; every row lists the keys in the CONTRACTS 3.11 order. */
function chunkOf(line: BtmCrashLine): string {
  return `${JSON.stringify(line)}\n`;
}

const throwsNoSuchId: AppHandler = () => Promise.reject(new AppError('NO_SUCH_ID', 404));

test('TM1 a capture code gives its 4xx body, x-btm-ref and one stored BTM_CRASH line with the email fingerprint', async (t) => {
  const lines = captureBtmLines(t);
  const res = await run(throwsNoSuchId, appEvent('POST /api/app/signin', HERO_BODY));
  assert.equal(res.statusCode, 404);
  assert.equal(res.body, H3_BODY);
  assert.deepEqual(btmHeaderValues(res), { 'x-btm-ref': HERO_TRACE_ID });
  const line = onlyCrashLine(lines);
  assert.equal(line.stored, true);
  assert.equal(line.reason, 'stored');
  assert.equal(line.fingerprints['request.body.email'], '‹email: 24 chars · 3 capitals›');
  assert.equal(lines[0], chunkOf({ tag: 'BTM_CRASH', ref: HERO_TRACE_ID, signature: line.signature, fingerprints: HERO_FINGERPRINTS, stored: true, reason: 'stored' }));
});

test('TM2 an AppError that is not a capture code gives its 4xx body, no x-btm header, no line', async (t) => {
  const lines = captureBtmLines(t);
  const res = await run(() => Promise.reject(new AppError('BAD_EMAIL', 400)), appEvent('POST /api/app/signin', '{"email":"x"}'));
  assert.equal(res.statusCode, 400);
  assert.equal(res.body, '{"code":"BAD_EMAIL","message":"Enter a valid email address"}');
  assert.deepEqual(btmHeaders(res), []);
  assert.deepEqual(lines, []);
});

test('TM3 any other throw with the daily cap reached gives a 500, x-btm-status quota and an unstored BTM_CRASH line', async (t) => {
  const lines = captureBtmLines(t);
  const res = await run(() => Promise.reject(new TypeError('x')), appEvent('POST /api/app/signin', HERO_BODY), 'daily-cap');
  assert.equal(res.statusCode, 500);
  assert.equal(res.body, '{"message":"Something went wrong"}');
  assert.deepEqual(btmHeaderValues(res), { 'x-btm-status': 'quota' });
  const line = onlyCrashLine(lines);
  assert.equal(line.ref, null);
  assert.equal(line.stored, false);
  assert.equal(line.reason, 'daily-cap');
  assert.equal(lines[0], chunkOf({ tag: 'BTM_CRASH', ref: null, signature: line.signature, fingerprints: HERO_FINGERPRINTS, stored: false, reason: 'daily-cap' }));
});

test('TM4 a returned 502 keeps the app response plus x-btm-ref, and the line has signature HTTP_502 @ unknown', async (t) => {
  const lines = captureBtmLines(t);
  const res = await run(() => Promise.resolve({ statusCode: 502, body: '{}' }), appEvent('POST /api/app/signin', HERO_BODY));
  assert.deepEqual(res, { statusCode: 502, body: '{}', headers: { 'x-btm-ref': HERO_TRACE_ID } });
  const line = onlyCrashLine(lines);
  assert.equal(line.signature, 'HTTP_502 @ unknown');
  assert.equal(
    lines[0],
    '{"tag":"BTM_CRASH","ref":"4bf92f3577b34da6a3ce929d0e0e4736","signature":"HTTP_502 @ unknown","fingerprints":{"request.body.email":"‹email: 24 chars · 3 capitals›"},"stored":true,"reason":"stored"}\n',
  );
});

test('TM5 a 200 passes through unchanged, no x-btm header, no line', async (t) => {
  const lines = captureBtmLines(t);
  const ok = jsonResult(200, { userId: 'u_7c1e4a9b2d5f8036' });
  const res = await run(() => Promise.resolve(ok), appEvent('POST /api/app/signin', '{"email":"a@example.com"}'));
  assert.deepEqual(res, ok);
  assert.deepEqual(btmHeaders(res), []);
  assert.deepEqual(lines, []);
});

test('TM6 an event with __btm and BTM_REPLAY_ALLOWED unset gets 403 REPLAY_NOT_ALLOWED, no line', async (t) => {
  const saved = process.env.BTM_REPLAY_ALLOWED;
  delete process.env.BTM_REPLAY_ALLOWED;
  try {
    const lines = captureBtmLines(t);
    let called = false;
    const event: HttpApiEvent = { ...appEvent('POST /api/app/signin', '{"email":"a@example.com"}'), __btm: structuredClone(REPLAY_BLOCK) };
    const res = await run(() => {
      called = true;
      return Promise.resolve(jsonResult(200, {}));
    }, event);
    assert.equal(res.statusCode, 403);
    assert.equal(res.body, '{"code":"REPLAY_NOT_ALLOWED","message":"Replay is not allowed on this function"}');
    assert.equal(called, false);
    assert.deepEqual(lines, []);
  } finally {
    if (saved === undefined) delete process.env.BTM_REPLAY_ALLOWED;
    else process.env.BTM_REPLAY_ALLOWED = saved;
  }
});

test('TM7 with no traceparent header the x-btm-ref is a new trace id', async (t) => {
  const lines = captureBtmLines(t);
  const event = appEvent('POST /api/app/signin', TEST_USER_BODY);
  const headers = Object.fromEntries(Object.entries(event.headers).filter(([name]) => name !== HEADER_TRACEPARENT));
  const res = await run(throwsNoSuchId, { ...event, headers });
  const ref = res.headers?.['x-btm-ref'] ?? '';
  assert.match(ref, TRACE_ID_RE);
  const line = onlyCrashLine(lines);
  assert.equal(line.ref, ref);
});

test('TM8 the raw email never appears in the response, the log line or the stored item', async (t) => {
  const lines = captureBtmLines(t);
  const cases: { app: AppHandler; reason: BtmCrashLine['reason'] }[] = [
    { app: throwsNoSuchId, reason: 'stored' },
    { app: () => Promise.reject(new TypeError('x')), reason: 'daily-cap' },
    { app: () => Promise.resolve({ statusCode: 502, body: '{}' }), reason: 'stored' },
  ];
  for (const { app, reason } of cases) {
    const { deps, recorded } = fakeDeps(reason);
    const res = await runWith(deps, app, appEvent('POST /api/app/signin', HERO_BODY));
    assert.equal(JSON.stringify(res).includes(HERO_EMAIL), false);
    assert.equal(recorded.capsules.length, 1);
    assert.equal(JSON.stringify(recorded.capsules).includes(HERO_EMAIL), false);
  }
  assert.equal(lines.length, 3);
  assert.equal(lines.some((line) => line.includes(HERO_EMAIL)), false);
});

test('TM9 a throw from fakeCapsule gives x-btm-status not-stored and a write-failed line without the message', async (t) => {
  const lines = captureBtmLines(t);
  const { deps, recorded } = fakeDeps('stored');
  deps.fakeCapsule = () => {
    throw new Error('boom');
  };
  const res = await runWith(deps, throwsNoSuchId, appEvent('POST /api/app/signin', HERO_BODY));
  assert.equal(res.statusCode, 404);
  assert.equal(res.body, H3_BODY);
  assert.deepEqual(btmHeaderValues(res), { 'x-btm-status': 'not-stored' });
  const line = onlyCrashLine(lines);
  assert.equal(line.ref, null);
  assert.equal(line.stored, false);
  assert.equal(line.reason, 'write-failed');
  assert.equal(line.fingerprints['request.body.email'], '‹email: 24 chars · 3 capitals›');
  assert.equal(lines[0], chunkOf({ tag: 'BTM_CRASH', ref: null, signature: line.signature, fingerprints: HERO_FINGERPRINTS, stored: false, reason: 'write-failed' }));
  assert.equal(lines.some((chunk) => chunk.includes('boom')), false);
  assert.deepEqual(recorded.capsules, []);
});

test('TM10 with the real fakeCapsule, Test and User reach neither the stored capsule nor the response nor the log line', async (t) => {
  const lines = captureBtmLines(t);
  const { deps, recorded } = fakeDeps('stored');
  const res = await runWith(deps, throwsNoSuchId, appEvent('POST /api/app/signin', TEST_USER_BODY, { 'user-agent': 'test' }));
  assert.equal(recorded.capsules.length, 1);
  const capsule = recorded.capsules[0];
  if (capsule === undefined) assert.fail('writeCapsule was not called');
  const withoutFacts = JSON.stringify(capsule, (key: string, value: unknown) => (key === 'sceneFacts' ? undefined : value));
  assert.equal(withoutFacts.includes('Test'), false);
  assert.equal(withoutFacts.includes('User'), false);
  assert.equal(JSON.stringify(capsule).toLowerCase().includes('test.user'), false);
  assert.deepEqual(capsule.fingerprints['request.body.email'], fingerprint('Test.User@Example.com', 'email'));
  for (const text of [JSON.stringify(res), ...lines]) {
    assert.equal(text.includes('Test'), false);
    assert.equal(text.includes('User'), false);
    assert.equal(text.toLowerCase().includes('test.user'), false);
  }
});

test('TM11 with BTM_REPLAY_ALLOWED=true a __btm event replays in process and writes one BTM_REPLAY line, no capture', async (t) => {
  const saved = process.env.BTM_REPLAY_ALLOWED;
  process.env.BTM_REPLAY_ALLOWED = 'true';
  try {
    const lines = captureBtmLines(t);
    const { deps, recorded } = fakeDeps('stored');
    const event: HttpApiEvent = { ...appEvent('POST /api/app/signin', '{"email":"a@example.com"}'), __btm: structuredClone(REPLAY_BLOCK) };
    const res = await runWith(deps, () => Promise.resolve({ statusCode: 502, body: '{}' }), event);
    assert.equal(res.statusCode, 502);
    assert.deepEqual(lines, ['{"tag":"BTM_REPLAY","result":"reproduced","line":"Reproduced: same signature (HTTP_502 @ unknown)"}\n']);
    assert.deepEqual(recorded.capsules, []);
    assert.deepEqual(recorded.raws, []);
  } finally {
    if (saved === undefined) delete process.env.BTM_REPLAY_ALLOWED;
    else process.env.BTM_REPLAY_ALLOWED = saved;
  }
});

test('TM11b when the replay fails after the app returned, step 9 returns the app result and one BTM_ERROR line', async (t) => {
  const saved = process.env.BTM_REPLAY_ALLOWED;
  process.env.BTM_REPLAY_ALLOWED = 'true';
  try {
    const lines = captureBtmLines(t);
    const { deps, recorded } = fakeDeps('stored');
    const options: WithTimeMachineOptions = {
      ...OPTS,
      expectations: { 'POST /api/app/signin': { id: 'test-rule', text: 'Test rule', holds: () => { throw new TypeError('secret-marker'); } } },
    };
    const event: HttpApiEvent = { ...appEvent('POST /api/app/signin', '{"email":"a@example.com"}'), __btm: structuredClone(REPLAY_BLOCK) };
    const res = await createWithTimeMachine(deps)(() => Promise.resolve(jsonResult(200, { ok: true })), options)(event, LAMBDA_CONTEXT);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body, '{"ok":true}');
    assert.equal(lines.length, 1);
    const line = JSON.parse(lines[0] ?? '') as { tag: string; fn: string; signature: string };
    assert.deepEqual({ tag: line.tag, fn: line.fn }, { tag: 'BTM_ERROR', fn: 'AppFn' });
    assert.equal(line.signature.startsWith('TypeError @ '), true);
    assert.equal(lines[0]?.includes('secret-marker'), false);
    assert.deepEqual(recorded.capsules, []);
  } finally {
    if (saved === undefined) delete process.env.BTM_REPLAY_ALLOWED;
    else process.env.BTM_REPLAY_ALLOWED = saved;
  }
});

test('TM12 the recorded RawCapture holds the fields of rule 7.3', async (t) => {
  captureBtmLines(t);
  const { deps, recorded } = fakeDeps('stored');
  await runWith(deps, throwsNoSuchId, appEvent('POST /api/app/signin', TEST_USER_BODY, { 'user-agent': 'test' }));
  assert.equal(recorded.raws.length, 1);
  const raw = recorded.raws[0];
  if (raw === undefined) assert.fail('fakeCapsule was not called');
  assert.match(raw.signature, /^NO_SUCH_ID @ /);
  // signature and site are compared with themselves: never assert the site of a thrown error (A-T10).
  assert.deepEqual(raw, {
    v: 1,
    raw: true,
    ref: HERO_TRACE_ID,
    traceId: HERO_TRACE_ID,
    spanId: '00f067aa0ba902b7',
    app: 'darwaza',
    status: 'saved',
    trigger: { kind: 'capture-code', code: 'NO_SUCH_ID' },
    createdAt: '2026-12-17T14:30:00.000Z',
    expiresAt: 1798122600,
    hiddenAfter: null,
    gitSha: process.env.GIT_SHA ?? 'unknown',
    instant: { timeEpoch: 1797517800000, tz: process.env.TZ ?? ':UTC' },
    request: {
      method: 'POST',
      routeKey: 'POST /api/app/signin',
      rawPath: '/api/app/signin',
      pathParameters: {},
      headers: { 'content-type': 'application/json', traceparent: HERO_TRACEPARENT },
      body: { email: 'Test.User@Example.com' },
    },
    response: { statusCode: 404, code: 'NO_SUCH_ID' },
    signature: raw.signature,
    site: raw.site,
    labels: { route: 'this request', storedBy: {} },
    dbTape: [],
    probes: [],
    sceneFacts: {
      'request.body.email': { domainIsPublicWebmail: false, domainIsReservedOrTest: true, matchedAppValueList: false, exactLookupHit: false, lowercaseLookupHit: false },
    },
    expectation: null,
    logs: [],
  });
});

test('TM14 an AppError-shaped error not made by @btm/shared is a capture code: 404, x-btm-ref, one stored line', async (t) => {
  const lines = captureBtmLines(t);
  const { deps, recorded } = fakeDeps('stored');
  const darwazaShaped = Object.assign(new Error('No account with this email'), { name: 'AppError', code: 'NO_SUCH_ID', status: 404 });
  const res = await runWith(deps, () => Promise.reject(darwazaShaped), appEvent('POST /api/app/signin', TEST_USER_BODY));
  assert.equal(res.statusCode, 404);
  assert.equal(res.body, '{"code":"NO_SUCH_ID","message":"No account with this email"}');
  assert.deepEqual(btmHeaderValues(res), { 'x-btm-ref': HERO_TRACE_ID });
  const line = onlyCrashLine(lines);
  assert.equal(line.stored, true);
  assert.equal(line.reason, 'stored');
  assert.match(line.signature, /^NO_SUCH_ID @ /);
  assert.deepEqual(recorded.raws.map((raw) => raw.trigger), [{ kind: 'capture-code', code: 'NO_SUCH_ID' }]);
});

const OPTSP: WithTimeMachineOptions = { ...OPTS, keepRecent: ['POST /api/app/dues/pay'] };
const PAY_RULE = { id: 'stored-amount-equals-screen', text: 'The stored amount equals the amount on screen' };
const paysOk: AppHandler = () => Promise.resolve(jsonResult(201, { ok: true }));

/** The PD rows: the dues/pay request of a keepRecent route, answered 201 by the app. */
function runPending(deps: TimeMachineDeps, options: WithTimeMachineOptions = OPTSP): Promise<HttpResult> {
  return createWithTimeMachine(deps)(paysOk, options)(appEvent('POST /api/app/dues/pay', '{"head":"corpus","amount":"1,00,000"}'), LAMBDA_CONTEXT);
}

test('PD3 a keepRecent route under 500 stores one pending capsule and returns the app result unchanged, with no line', async (t) => {
  const lines = captureBtmLines(t);
  const { deps, recorded } = fakeDeps('stored');
  const res = await runPending(deps);
  assert.deepEqual(res, jsonResult(201, { ok: true }));
  assert.deepEqual(btmHeaders(res), []);
  const raw = recorded.raws[0];
  if (raw === undefined) assert.fail('fakeCapsule was not called');
  assert.deepEqual(raw.trigger, { kind: 'pending' });
  assert.equal(raw.status, 'pending');
  assert.equal(raw.expiresAt, 1797604200);
  assert.equal(raw.hiddenAfter, 1797518700);
  assert.deepEqual(raw.response, { statusCode: 201, code: null });
  assert.equal(raw.signature, 'HTTP_201 @ unknown');
  assert.equal(raw.site, null);
  assert.equal(raw.expectation, null);
  assert.deepEqual(lines, []);
  assert.equal(recorded.capsules.length, 1);
});

test('PD4 an expectation that does not hold is recorded, and the signature names it', async (t) => {
  captureBtmLines(t);
  const { deps, recorded } = fakeDeps('stored');
  await runPending(deps, { ...OPTSP, expectations: { 'POST /api/app/dues/pay': { ...PAY_RULE, holds: () => false } } });
  const raw = recorded.raws[0];
  if (raw === undefined) assert.fail('fakeCapsule was not called');
  assert.deepEqual(raw.expectation, { ...PAY_RULE, held: false });
  assert.equal(raw.signature, 'EXPECTATION_FAILED/stored-amount-equals-screen @ unknown');
});

test('PD5 the expectation gets the body, the response, the writes, the instant and SOCIETY_TZ', async (t) => {
  captureBtmLines(t);
  const { deps, recorded } = fakeDeps('stored');
  const seen: ExpectationContext[] = [];
  const holds = (ctx: ExpectationContext): boolean => {
    seen.push(ctx);
    return true;
  };
  await runPending(deps, { ...OPTSP, expectations: { 'POST /api/app/dues/pay': { ...PAY_RULE, holds } } });
  const ctx = seen[0];
  if (ctx === undefined) assert.fail('holds was not called');
  assert.deepEqual(ctx.body, { head: 'corpus', amount: '1,00,000' });
  assert.deepEqual(ctx.response, jsonResult(201, { ok: true }));
  assert.deepEqual(ctx.writes, []);
  assert.equal(ctx.timeEpoch, 1797517800000);
  assert.equal(Object.hasOwn(ctx.env, 'SOCIETY_TZ'), true);
  assert.equal(recorded.raws[0]?.signature, 'HTTP_201 @ unknown');
});

test('PD6 an expectation that throws writes no capsule and one BTM_ERROR line, and the response is the app result', async (t) => {
  const lines = captureBtmLines(t);
  const { deps, recorded } = fakeDeps('stored');
  const holds = (): boolean => {
    throw new Error('x');
  };
  const res = await runPending(deps, { ...OPTSP, expectations: { 'POST /api/app/dues/pay': { ...PAY_RULE, holds } } });
  assert.deepEqual(res, jsonResult(201, { ok: true }));
  assert.deepEqual(recorded.capsules, []);
  assert.equal(lines.length, 1);
  const line = JSON.parse(lines[0] ?? '{}') as { tag?: unknown; fn?: unknown };
  assert.equal(line.tag, 'BTM_ERROR');
  assert.equal(line.fn, 'AppFn');
});

test('PD7 with the daily cap reached the response is unchanged, with no header and no line', async (t) => {
  const lines = captureBtmLines(t);
  const { deps } = fakeDeps('daily-cap');
  const res = await runPending(deps);
  assert.deepEqual(res, jsonResult(201, { ok: true }));
  assert.deepEqual(btmHeaders(res), []);
  assert.deepEqual(lines, []);
});

test('an expectation that changes its argument changes neither the response nor the capsule', async (t) => {
  captureBtmLines(t);
  const { deps, recorded } = fakeDeps('stored');
  const holds = (ctx: ExpectationContext): boolean => {
    ctx.response.headers = { 'x-btm-ref': 'changed' };
    if (typeof ctx.body === 'object' && ctx.body !== null && !Array.isArray(ctx.body)) ctx.body.amount = 'changed';
    return true;
  };
  const res = await runPending(deps, { ...OPTSP, expectations: { 'POST /api/app/dues/pay': { ...PAY_RULE, holds } } });
  assert.deepEqual(res, jsonResult(201, { ok: true }));
  assert.deepEqual(recorded.raws[0]?.request.body, { head: 'corpus', amount: '1,00,000' });
});
