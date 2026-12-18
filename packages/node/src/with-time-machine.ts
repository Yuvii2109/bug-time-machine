import { randomBytes } from 'node:crypto';
import { fakeCapsule, formatReplayLine, runReplay } from '@btm/replay';
import {
  AppError,
  CAPSULE_MAX_BYTES,
  CAPSULE_TTL_SECONDS,
  HEADER_REF,
  HEADER_STATUS,
  HEADER_TRACEPARENT,
  appErrorResult,
  crashResult,
  describeShort,
  fingerprint,
  formatSignature,
  isAppError,
  parseTraceparent,
  randomHex,
  readJsonBody,
  signatureOfError,
} from '@btm/shared';
import type {
  AppHandler,
  BtmCrashLine,
  BtmReplayLine,
  Capsule,
  ErrorSignature,
  ExpectationContext,
  ExpectationRecord,
  FieldKind,
  HttpApiEvent,
  HttpResult,
  Item,
  JsonValue,
  LambdaHandler,
  RawCapture,
  Ref,
  ReplayOutcome,
  ShadowProbe,
  TraceId,
  ValueKind,
  WithTimeMachineOptions,
} from '@btm/shared';
import { writeCapsule } from './capsule-writer.ts';
import { runInContext } from './context.ts';
import type { InvocationContext, RawDbCall } from './context.ts';
import { reduceEvent } from './headers.ts';
import { writeLogLine } from './log.ts';
import { isKeepRecent, pendingTimes } from './pending.ts';
import { runProbes } from './probes.ts';
import { sceneFactsOf } from './scene-facts.ts';

/** The same wrapper with its side effects passed in, so tests can use fakes. withTimeMachine = createWithTimeMachine(<real deps>). */
export interface TimeMachineDeps {
  runProbes: (calls: readonly RawDbCall[], options: WithTimeMachineOptions) => Promise<ShadowProbe[]>;
  fakeCapsule: (raw: RawCapture, options: { key: Uint8Array; valueKinds?: Record<string, ValueKind> }) => Capsule;
  writeCapsule: (capsule: Capsule, nowEpochMs: number) => Promise<BtmCrashLine['reason']>;
  randomKey: () => Uint8Array;            // real: randomBytes(32) from node:crypto, a new key per capture
  nowEpochMs: () => number;               // real: Date.now
}

/** What the app did: returned a result or threw. */
type AppOutcome = { kind: 'result'; result: HttpResult } | { kind: 'threw'; err: unknown };

async function runApp(app: AppHandler, event: HttpApiEvent): Promise<AppOutcome> {
  try {
    return { kind: 'result', result: await app(event) };
  } catch (err) {
    return { kind: 'threw', err };
  }
}

/** CONTRACTS 4.2 step 5: an app outcome that triggers a capture. */
type Trigger =
  | { kind: 'capture-code'; err: AppError }
  | { kind: 'exception'; err: unknown }
  | { kind: 'status-5xx'; result: HttpResult };

/** Step 5's table: the capture trigger, or null when the outcome is not captured. */
function triggerOf(outcome: AppOutcome, captureCodes: readonly string[]): Trigger | null {
  if (outcome.kind === 'result') return outcome.result.statusCode >= 500 ? { kind: 'status-5xx', result: outcome.result } : null;
  if (!isAppError(outcome.err)) return { kind: 'exception', err: outcome.err };
  return captureCodes.includes(outcome.err.code) ? { kind: 'capture-code', err: outcome.err } : null;
}

/** CONTRACTS 4.2 step 5's response when there is no capture (triggerOf gave null). */
function respond(outcome: AppOutcome): HttpResult {
  if (outcome.kind === 'result') return outcome.result;
  const err = outcome.err;
  if (isAppError(err)) return appErrorResult(err);
  return crashResult(null);
}

/** Step 5's response for a capture. Rule 7.6: capture headers are added, and win a name clash. */
function captureResponse(trigger: Trigger, ref: Ref | null, headers: Record<string, string>): HttpResult {
  switch (trigger.kind) {
    case 'capture-code':
      return appErrorResult(trigger.err, headers);
    case 'exception':
      return crashResult(ref, headers);
    case 'status-5xx':
      return { ...trigger.result, headers: { ...trigger.result.headers, ...headers } };
  }
}

/** Step 6.7. */
function captureHeadersOf(reason: BtmCrashLine['reason'], traceId: TraceId): Record<string, string> {
  if (reason === 'stored') return { [HEADER_REF]: traceId };
  return { [HEADER_STATUS]: reason === 'daily-cap' ? 'quota' : 'not-stored' };
}

type CaptureFacts = Pick<RawCapture, 'trigger' | 'response' | 'signature' | 'site'>;

/** Step 6.1 (signature, site) and the trigger and response fields of rule 7.3. */
function factsOf(trigger: Trigger): CaptureFacts {
  switch (trigger.kind) {
    case 'capture-code': {
      const { code, status } = trigger.err;
      return { trigger: { kind: 'capture-code', code }, response: { statusCode: status, code }, ...signatureOfError(trigger.err) };
    }
    case 'exception':
      return { trigger: { kind: 'exception' }, response: { statusCode: 500, code: null }, ...signatureOfError(trigger.err) };
    case 'status-5xx': {
      const status = trigger.result.statusCode;
      return { trigger: { kind: 'status-5xx', status }, response: { statusCode: status, code: null }, signature: formatSignature(`HTTP_${status}`, null), site: null };
    }
  }
}

/** Rule 7.3: the reduced event's body read with readJsonBody at CAPSULE_MAX_BYTES, or null when that throws. */
function bodyOf(event: HttpApiEvent): JsonValue | null {
  try {
    return readJsonBody(event, CAPSULE_MAX_BYTES);
  } catch {
    return null;
  }
}

/** Rule 7.4: only email, text and amount fields are fingerprinted, with these kinds. A Map, so a body key never reads the prototype. */
const FIELD_KINDS: ReadonlyMap<ValueKind | undefined, FieldKind> = new Map([['email', 'email'], ['text', 'text'], ['amount', 'number-like']]);

/** Rule 7.4: "‹describeShort›" of each top-level string field of a JSON-object body, keyed by its path. */
function fingerprintsOf(body: JsonValue | null, valueKinds: Record<string, ValueKind> = {}): Record<string, string> {
  const out: Record<string, string> = {};
  if (typeof body !== 'object' || body === null || Array.isArray(body)) return out;
  for (const [field, value] of Object.entries(body)) {
    const kind = FIELD_KINDS.get(valueKinds[field]);
    if (typeof value === 'string' && kind !== undefined) out[`request.body.${field}`] = `‹${describeShort(fingerprint(value, kind))}›`;
  }
  return out;
}

/** Rule 7.3: the RawCapture, keys in the CONTRACTS 3.5 order with `raw` after `v`. */
function rawCaptureOf(ctx: InvocationContext, event: HttpApiEvent, body: JsonValue | null, facts: CaptureFacts, probes: ShadowProbe[]): RawCapture {
  const { options, timeEpoch } = ctx;
  return {
    v: 1,
    raw: true,
    ref: ctx.traceId,
    traceId: ctx.traceId,
    spanId: ctx.spanId,
    app: options.app,
    status: 'saved',
    trigger: facts.trigger,
    createdAt: new Date(timeEpoch).toISOString(),
    expiresAt: Math.floor(timeEpoch / 1000) + CAPSULE_TTL_SECONDS,
    hiddenAfter: null,
    gitSha: process.env.GIT_SHA ?? 'unknown',
    instant: { timeEpoch, tz: ctx.tz },
    request: {
      method: event.requestContext.http.method,
      routeKey: event.routeKey,
      rawPath: event.rawPath,
      pathParameters: event.pathParameters ?? {},
      headers: event.headers,
      body,
    },
    response: facts.response,
    signature: facts.signature,
    site: facts.site,
    labels: { route: options.labels?.routes?.[event.routeKey] ?? 'this request', storedBy: { ...options.labels?.storedBy } },
    dbTape: ctx.dbCalls.map((call, i) => ({ i, op: call.op, table: call.table, input: call.input, outcome: call.outcome })),
    probes,
    sceneFacts: sceneFactsOf(body, options, ctx.dbCalls, probes),
    expectation: null,
    logs: ctx.logs,
  };
}

/**
 * CONTRACTS 4.2 step 6. Never throws: a throw in sub-steps 1 to 5 gives 'write-failed', and the
 * BTM_CRASH line is still written. The fingerprints come from the raw body before any dep runs.
 */
async function capture(deps: TimeMachineDeps, ctx: InvocationContext, event: HttpApiEvent, trigger: Trigger): Promise<BtmCrashLine['reason']> {
  const body = bodyOf(event);
  const fingerprints = fingerprintsOf(body, ctx.options.valueKinds);
  // Used only if sub-step 1 itself throws (3.8 rule 4).
  let signature = formatSignature('NonError', null);
  let reason: BtmCrashLine['reason'];
  try {
    const facts = factsOf(trigger);
    signature = facts.signature;
    const probes = await deps.runProbes(ctx.dbCalls, ctx.options);
    const raw = rawCaptureOf(ctx, event, body, facts, probes);
    // The key is an argument only: no variable holds it after this call (4.2 Do NOT).
    const capsule = deps.fakeCapsule(raw, { key: deps.randomKey(), valueKinds: ctx.options.valueKinds });
    reason = await deps.writeCapsule(capsule, deps.nowEpochMs());
  } catch {
    reason = 'write-failed';
  }
  const stored = reason === 'stored';
  writeLogLine({ tag: 'BTM_CRASH', ref: stored ? ctx.traceId : null, signature, fingerprints, stored, reason });
  return reason;
}

/** ExpectationContext.writes: every PutItem that was written, as its logical table and its item. */
function writesOf(calls: readonly RawDbCall[]): ExpectationContext['writes'] {
  const writes: ExpectationContext['writes'] = [];
  for (const call of calls) {
    const item = call.input.Item;
    if (call.op !== 'PutItem' || call.outcome.kind !== 'written') continue;
    if (typeof item !== 'object' || item === null || Array.isArray(item)) continue;
    writes.push({ table: call.table, item: structuredClone(item) satisfies Item });
  }
  return writes;
}

/**
 * The route's expectation, evaluated in memory, or null when the route has none. A throwing holds propagates (step 9).
 * The rule gets copies, as in replay: a rule that changes its argument cannot change the response or the capsule.
 */
function expectationOf(ctx: InvocationContext, routeKey: string, body: JsonValue | null, result: HttpResult): ExpectationRecord | null {
  const rules = ctx.options.expectations;
  if (rules === undefined || !Object.hasOwn(rules, routeKey)) return null;
  const rule = rules[routeKey];
  if (rule === undefined) return null;
  const held = rule.holds({
    body: structuredClone(body),
    response: structuredClone(result),
    writes: writesOf(ctx.dbCalls),
    timeEpoch: ctx.timeEpoch,
    env: { SOCIETY_TZ: process.env.SOCIETY_TZ },
  });
  return { id: rule.id, text: rule.text, held };
}

/**
 * CONTRACTS 4.2 step 5, the `< 500` keepRecent row (Y-T13): one hidden pending capsule. The response is the
 * app's result whatever the writer returns, and no BTM_CRASH line is written (internal choice: the request
 * succeeded). A throw here (holds, probes or faking) reaches step 9: one BTM_ERROR line, no capsule.
 */
async function keepPending(deps: TimeMachineDeps, ctx: InvocationContext, event: HttpApiEvent, result: HttpResult): Promise<void> {
  const body = bodyOf(event);
  const expectation = expectationOf(ctx, event.routeKey, body, result);
  const code = expectation?.held === false ? `EXPECTATION_FAILED/${expectation.id}` : `HTTP_${result.statusCode}`;
  const facts: CaptureFacts = { trigger: { kind: 'pending' }, response: { statusCode: result.statusCode, code: null }, signature: formatSignature(code, null), site: null };
  const probes = await deps.runProbes(ctx.dbCalls, ctx.options);
  // Overriding keys keeps their 3.5 position.
  const raw: RawCapture = { ...rawCaptureOf(ctx, event, body, facts, probes), status: 'pending', ...pendingTimes(ctx.timeEpoch), expectation };
  // The key is an argument only: no variable holds it after this call (4.2 Do NOT).
  const capsule = deps.fakeCapsule(raw, { key: deps.randomKey(), valueKinds: ctx.options.valueKinds });
  await deps.writeCapsule(capsule, deps.nowEpochMs());
}

/** Step 9's log line. Best effort: it never throws. */
function logOwnError(err: unknown): void {
  try {
    writeLogLine({ tag: 'BTM_ERROR', fn: 'AppFn', signature: signatureOfError(err).signature });
  } catch {
    // The log line is best effort.
  }
}

/** Step 8.2's result. */
function replayResultOf(outcome: ReplayOutcome, recorded: ErrorSignature): BtmReplayLine['result'] {
  if (outcome.kind === 'failure') return outcome.signature === recorded ? 'reproduced' : 'not-reproduced';
  if (outcome.kind === 'pass') return 'not-reproduced';
  return 'inconclusive';
}

/** Step 8.3. */
function replayResponseOf(outcome: ReplayOutcome): HttpResult {
  return outcome.kind === 'failure' || outcome.kind === 'pass' ? outcome.response : crashResult(null);
}

/** CONTRACTS 4.2 step 8 (rule 7.7), inside step 9's envelope: it never throws. No capture runs here. */
async function replayBranch(app: AppHandler, options: WithTimeMachineOptions, event: HttpApiEvent): Promise<HttpResult> {
  let outcome: ReplayOutcome | undefined;
  // Step 9 needs the app's result even when runReplay rejects after the app returned (a throwing expectation).
  let appResult: HttpResult | undefined;
  const recordingApp: AppHandler = async (replayEvent) => {
    appResult = await app(replayEvent);
    return appResult;
  };
  try {
    // Rule 7.7: a shallow copy of the event without the __btm key.
    const { __btm: block, ...eventWithoutBtm } = event;
    if (block === undefined) throw new TypeError('the __btm key holds no replay block');
    outcome = await runReplay({ app: recordingApp, btmOptions: options }, eventWithoutBtm, block, { silence: false });
    writeLogLine({ tag: 'BTM_REPLAY', result: replayResultOf(outcome, block.signature), line: formatReplayLine(outcome, block.signature) });
    return replayResponseOf(outcome);
  } catch (err) {
    logOwnError(err);
    if (outcome !== undefined) return replayResponseOf(outcome);
    return appResult ?? crashResult(null);
  }
}

export function createWithTimeMachine(deps: TimeMachineDeps): (app: AppHandler, options: WithTimeMachineOptions) => LambdaHandler {
  return (app, options) => async (event) => {
    // A non-object event skips step 1 and fails inside the step 9 envelope: the handler never rejects.
    if (typeof event === 'object' && event !== null && '__btm' in event) {
      if (process.env.BTM_REPLAY_ALLOWED === 'true') return replayBranch(app, options, event);
      return appErrorResult(new AppError('REPLAY_NOT_ALLOWED', 403));
    }
    let outcome: AppOutcome | undefined;
    try {
      const reduced = reduceEvent(event, options.allowHeaders ?? []);
      const ids = parseTraceparent(reduced.headers[HEADER_TRACEPARENT]) ?? { traceId: randomHex(16), spanId: randomHex(8) };
      const ctx: InvocationContext = {
        traceId: ids.traceId,
        spanId: ids.spanId,
        timeEpoch: event.requestContext.timeEpoch,
        tz: process.env.TZ ?? ':UTC',
        options,
        dbCalls: [],
        logs: [],
        scrubber: null,
      };
      outcome = await runInContext(ctx, () => runApp(app, reduced));
      const trigger = triggerOf(outcome, options.captureCodes);
      if (trigger === null) {
        if (outcome.kind === 'result' && isKeepRecent(reduced.routeKey, options)) await keepPending(deps, ctx, reduced, outcome.result);
        return respond(outcome);
      }
      const reason = await capture(deps, ctx, reduced, trigger);
      return captureResponse(trigger, reason === 'stored' ? ctx.traceId : null, captureHeadersOf(reason, ctx.traceId));
    } catch (err) {
      // Step 9: BTM's own error. Never rethrow.
      logOwnError(err);
      return outcome?.kind === 'result' ? outcome.result : crashResult(null);
    }
  };
}

/** The real deps (CONTRACTS 4.2, Y-T06b). runProbes uses its default client, BTM's own, never the app's. */
const realDeps: TimeMachineDeps = {
  runProbes: (calls, options) => runProbes(calls, options),
  fakeCapsule,
  writeCapsule,
  randomKey: () => randomBytes(32),
  nowEpochMs: () => Date.now(),
};

const wrap = createWithTimeMachine(realDeps);

export function withTimeMachine(app: AppHandler, options: WithTimeMachineOptions): LambdaHandler {
  return wrap(app, options);
}
