import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { Capsule, ErrorSignature, HttpApiEvent, ReplayBlock, ReplayOutcome, ReplayTarget } from '@btm/shared';
import { AppError, jsonResult } from '@btm/shared';
import { eventFromCapsule, formatReplayLine, replayBlockOf, runReplay } from '../src/index.ts';
import { HERO_OPTIONS, heroApp } from './fixtures/hero-app.ts';

function readS(): Capsule {
  const text = readFileSync(import.meta.dirname + '/../../../fixtures/capsules/hero.sample.json', 'utf8');
  return JSON.parse(text) as Capsule;
}

const oldAllowed = process.env.BTM_REPLAY_ALLOWED;
before(() => { process.env.BTM_REPLAY_ALLOWED = 'true'; });
after(() => {
  if (oldAllowed === undefined) delete process.env.BTM_REPLAY_ALLOWED;
  else process.env.BTM_REPLAY_ALLOWED = oldAllowed;
});

const target: ReplayTarget = { app: heroApp, btmOptions: HERO_OPTIONS };
const SIG = 'NO_SUCH_ID @ signIn, packages/replay/test/fixtures/hero-app.ts:14';
const RECORDED = 'NO_SUCH_ID @ signIn, apps/darwaza-api/src/auth/signin.ts:14' as ErrorSignature;

function inputs(): { event: HttpApiEvent; block: ReplayBlock } {
  const S = readS();
  return { event: eventFromCapsule(S), block: replayBlockOf(S) };
}

function withoutMs(outcome: ReplayOutcome): Omit<ReplayOutcome, 'ms'> {
  const { ms: _ms, ...rest } = outcome;
  return rest;
}

function failureFields(outcome: ReplayOutcome): Extract<ReplayOutcome, { kind: 'failure' }> {
  assert.equal(outcome.kind, 'failure');
  if (outcome.kind !== 'failure') throw new Error('expected failure');
  return outcome;
}

test('RR1', async () => {
  const { event, block } = inputs();
  const outcome = await runReplay(target, event, block);
  assert.equal(outcome.kind, 'failure');
  assert.equal(outcome.signature, SIG);
  assert.equal(outcome.statusCode, 404);
  assert.deepEqual(outcome.assumptions, []);
});

test('RR2', async () => {
  const { event, block } = inputs();
  event.body = '{"email":"ashok.bhadra@example.com"}';
  const outcome = await runReplay(target, event, block);
  assert.equal(outcome.kind, 'pass');
  assert.equal(outcome.statusCode, 200);
});

test('RR3', async () => {
  const { event, block } = inputs();
  event.body = '{"email":"ASHOK.BHADRA@EXAMPLE.COM"}';
  const outcome = await runReplay(target, event, block);
  assert.equal(outcome.kind, 'failure');
  assert.equal(outcome.signature, SIG);
  assert.deepEqual(outcome.assumptions, ['AppTable: assumed no row for ACCT#… (another spelling of a key the capture saw)']);
});

test('RR4', async () => {
  const { event, block } = inputs();
  event.body = '{"email":"kiran.rao@example.com"}';
  const outcome = await runReplay(target, event, block);
  assert.equal(typeof outcome.ms, 'number');
  assert.deepEqual(withoutMs(outcome), { kind: 'unknown-key', table: 'AppTable', key: 'ACCT#…' });
});

test('RR5', async () => {
  const saved = process.env.BTM_REPLAY_ALLOWED;
  delete process.env.BTM_REPLAY_ALLOWED;
  try {
    const { event, block } = inputs();
    await assert.rejects(runReplay(target, event, block), (err: unknown) => err instanceof AppError && err.code === 'REPLAY_NOT_ALLOWED' && err.status === 403);
  } finally {
    if (saved === undefined) delete process.env.BTM_REPLAY_ALLOWED;
    else process.env.BTM_REPLAY_ALLOWED = saved;
  }
});

test('RR6', async () => {
  const savedDate = Date;
  const savedTz = process.env.TZ;
  try {
    delete process.env.TZ;
    const first = inputs();
    await runReplay(target, first.event, first.block);
    assert.equal('TZ' in process.env, false);
    assert.equal(Date === savedDate, true);
    process.env.TZ = 'Asia/Kolkata';
    const second = inputs();
    await runReplay(target, second.event, second.block);
    assert.equal(process.env.TZ, 'Asia/Kolkata');
    assert.equal(Date === savedDate, true);
  } finally {
    globalThis.Date = savedDate;
    if (savedTz === undefined) delete process.env.TZ;
    else process.env.TZ = savedTz;
  }
});

test('RR7', async () => {
  const { event, block } = inputs();
  const outcome = await runReplay({
    app: async () => jsonResult(200, { now: Date.now(), tz: process.env.TZ ?? null }),
    btmOptions: HERO_OPTIONS,
  }, event, block);
  assert.equal(outcome.kind, 'pass');
  if (outcome.kind === 'pass') assert.deepEqual(JSON.parse(outcome.response.body), { now: 1797517800000, tz: ':UTC' });
});

test('RR8', async () => {
  const savedLog = console.log;
  const { event, block } = inputs();
  const outcome = await runReplay({
    app: async () => { console.log('noise'); throw new Error('x'); },
    btmOptions: HERO_OPTIONS,
  }, event, block);
  assert.equal(outcome.kind, 'failure');
  assert.equal(outcome.statusCode, 500);
  assert.equal(console.log, savedLog);
});

test('L1', () => assert.equal(formatReplayLine({ kind: 'failure', signature: RECORDED, statusCode: 404, response: { statusCode: 404, body: '{}' }, assumptions: [], ms: 1 }, RECORDED), `Reproduced: same signature (${RECORDED})`));
test('L2', () => assert.equal(formatReplayLine({ kind: 'failure', signature: 'BAD_EMAIL @ unknown', statusCode: 400, response: { statusCode: 400, body: '{}' }, assumptions: [], ms: 1 }, RECORDED), `Not reproduced: different failure (BAD_EMAIL @ unknown; recorded ${RECORDED})`));
test('L3', () => assert.equal(formatReplayLine({ kind: 'pass', statusCode: 200, response: { statusCode: 200, body: '{}' }, assumptions: [], ms: 1 }, RECORDED), `Not reproduced: the request passed with status 200 (recorded ${RECORDED})`));
test('L4', () => assert.equal(formatReplayLine({ kind: 'unknown-key', table: 'AppTable', key: 'ACCT#…', ms: 1 }, RECORDED), 'Inconclusive: the app read a key the capture never saw (AppTable ACCT#…)'));
test('L5', () => assert.equal(formatReplayLine({ kind: 'unsupported', op: 'Query', ms: 1 }, RECORDED), 'Inconclusive: the app used Query, which the replay does not support'));

test('RX1', async () => {
  const { event, block } = inputs();
  const outcome = await runReplay({ app: () => Promise.resolve(jsonResult(200, { ok: true })), btmOptions: { ...HERO_OPTIONS, expectations: { 'POST /api/app/signin': { id: 'test-rule', text: 'Test rule', holds: () => false } } } }, event, block);
  const failure = failureFields(outcome);
  assert.deepEqual({ kind: failure.kind, signature: failure.signature, statusCode: failure.statusCode }, { kind: 'failure', signature: 'EXPECTATION_FAILED/test-rule @ unknown', statusCode: 200 });
});

test('RX2', async () => {
  const { event, block } = inputs();
  let context: unknown;
  const outcome = await runReplay({ app: () => Promise.resolve(jsonResult(200, { ok: true })), btmOptions: { ...HERO_OPTIONS, expectations: { 'POST /api/app/signin': { id: 'test-rule', text: 'Test rule', holds: (ctx) => { context = ctx; return true; } } } } }, event, block);
  assert.equal(outcome.kind, 'pass');
  assert.equal((context as { timeEpoch: number }).timeEpoch, 1797517800000);
  assert.deepEqual((context as { body: unknown }).body, { email: 'Ashok.Bhadra@Example.com' });
  assert.deepEqual((context as { writes: unknown }).writes, []);
});

test('RX3', async () => {
  const { event, block } = inputs();
  const outcome = await runReplay({ app: () => Promise.resolve(jsonResult(502, { message: 'x' })), btmOptions: HERO_OPTIONS }, event, block);
  const failure = failureFields(outcome);
  assert.deepEqual({ kind: failure.kind, signature: failure.signature, statusCode: failure.statusCode }, { kind: 'failure', signature: 'HTTP_502 @ unknown', statusCode: 502 });
});

test('RX4', async () => {
  const { event, block } = inputs();
  const outcome = await runReplay({ app: () => Promise.reject(new Error('x')), btmOptions: HERO_OPTIONS }, event, block);
  assert.equal(outcome.kind, 'failure');
  assert.equal(outcome.statusCode, 500);
  assert.equal(outcome.response.body, '{"message":"Something went wrong"}');
  assert.equal(outcome.signature.startsWith('Error @ '), true);
});

test('RX5', async () => {
  const { event, block } = inputs();
  const error = Object.assign(new Error('No account with this email'), { name: 'AppError', code: 'NO_SUCH_ID', status: 404 });
  const outcome = await runReplay({ app: () => Promise.reject(error), btmOptions: HERO_OPTIONS }, event, block);
  assert.equal(outcome.kind, 'failure');
  assert.equal(outcome.statusCode, 404);
  assert.equal(outcome.response.body, '{"code":"NO_SUCH_ID","message":"No account with this email"}');
  assert.equal(outcome.signature.startsWith('NO_SUCH_ID @ '), true);
});

test('RX6', async () => {
  const { event, block } = inputs();
  // A signal aborted with reason null throws exactly null.
  const app = async () => { AbortSignal.abort(null).throwIfAborted(); return jsonResult(200, { ok: true }); };
  const outcome = await runReplay({ app, btmOptions: HERO_OPTIONS }, event, block);
  const failure = failureFields(outcome);
  assert.deepEqual(
    { kind: failure.kind, signature: failure.signature, statusCode: failure.statusCode, body: failure.response.body },
    { kind: 'failure', signature: 'NonError @ unknown', statusCode: 500, body: '{"message":"Something went wrong"}' },
  );
});
