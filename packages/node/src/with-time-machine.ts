import { randomBytes } from 'node:crypto';
import {
  AppError,
  HEADER_TRACEPARENT,
  appErrorResult,
  crashResult,
  isAppError,
  parseTraceparent,
  randomHex,
  signatureOfError,
} from '@btm/shared';
import type {
  AppHandler,
  BtmCrashLine,
  Capsule,
  HttpApiEvent,
  HttpResult,
  LambdaHandler,
  RawCapture,
  ShadowProbe,
  ValueKind,
  WithTimeMachineOptions,
} from '@btm/shared';
import { runInContext } from './context.ts';
import type { InvocationContext, RawDbCall } from './context.ts';
import { reduceEvent } from './headers.ts';
import { writeLogLine } from './log.ts';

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

/**
 * CONTRACTS 4.2 step 5. Y-T04a: a capture trigger gets the step 5 response with no x-btm-* header
 * and no BTM_CRASH line; the capture itself (step 6) comes in Y-T04b.
 */
function respond(outcome: AppOutcome): HttpResult {
  if (outcome.kind === 'result') return outcome.result;
  const err = outcome.err;
  if (isAppError(err)) return appErrorResult(err);
  return crashResult(null);
}

export function createWithTimeMachine(deps: TimeMachineDeps): (app: AppHandler, options: WithTimeMachineOptions) => LambdaHandler {
  return (app, options) => async (event) => {
    // A non-object event skips step 1 and fails inside the step 9 envelope: the handler never rejects.
    if (typeof event === 'object' && event !== null && '__btm' in event) {
      // Y-T04a: the replay branch (step 8) comes in Y-T04b.
      if (process.env.BTM_REPLAY_ALLOWED === 'true') return crashResult(null);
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
      return respond(outcome);
    } catch (err) {
      // Step 9: BTM's own error. Never rethrow.
      try {
        writeLogLine({ tag: 'BTM_ERROR', fn: 'AppFn', signature: signatureOfError(err).signature });
      } catch {
        // The log line is best effort.
      }
      return outcome?.kind === 'result' ? outcome.result : crashResult(null);
    }
  };
}

/** Thursday deps (CONTRACTS 4.2 "Real deps by task"): Y-T06b replaces the three stubs with the real functions. */
const thursdayDeps: TimeMachineDeps = {
  runProbes: () => Promise.resolve([]),
  fakeCapsule: () => {
    throw new Error('not wired');
  },
  writeCapsule: () => Promise.resolve('write-failed'),
  randomKey: () => randomBytes(32),
  nowEpochMs: () => Date.now(),
};

const wrap = createWithTimeMachine(thursdayDeps);

export function withTimeMachine(app: AppHandler, options: WithTimeMachineOptions): LambdaHandler {
  return wrap(app, options);
}
