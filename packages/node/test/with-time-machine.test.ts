import { test } from 'node:test';
import type { TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { AppError, jsonResult } from '@btm/shared';
import type { AppHandler, BtmCrashLine, Capsule, HttpApiEvent, HttpResult, LambdaContextLike, RawCapture, ReplayBlock, WithTimeMachineOptions } from '@btm/shared';
import { createWithTimeMachine } from '../src/with-time-machine.ts';
import type { TimeMachineDeps } from '../src/with-time-machine.ts';
import { appEvent } from './fixtures/events.ts';

type Write = (chunk: string | Uint8Array, ...rest: unknown[]) => boolean;
const LAMBDA_CONTEXT: LambdaContextLike = { awsRequestId: 'test-1', functionName: 'AppFn' };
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

function heroSample(): Capsule {
  return JSON.parse(readFileSync(new URL('../../../fixtures/capsules/hero.sample.json', import.meta.url), 'utf8')) as Capsule;
}

function fakeDeps(reason: BtmCrashLine['reason']): { deps: TimeMachineDeps; recorded: Recorded } {
  const recorded: Recorded = { raws: [], capsules: [] };
  const deps: TimeMachineDeps = {
    runProbes: () => Promise.resolve([]),
    fakeCapsule: (raw) => {
      recorded.raws.push(raw);
      return heroSample();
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

test('TM2 an AppError that is not a capture code gives its 4xx body, no x-btm header, no line', async (t) => {
  const lines = captureBtmLines(t);
  const res = await run(() => Promise.reject(new AppError('BAD_EMAIL', 400)), appEvent('POST /api/app/signin', '{"email":"x"}'));
  assert.equal(res.statusCode, 400);
  assert.equal(res.body, '{"code":"BAD_EMAIL","message":"Enter a valid email address"}');
  assert.deepEqual(btmHeaders(res), []);
  assert.deepEqual(lines, []);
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
