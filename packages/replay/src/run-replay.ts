import {
  AppError,
  appErrorResult,
  crashResult,
  formatSignature,
  isAppError,
  signatureOfError,
} from '@btm/shared';
import type {
  ErrorSignature,
  HttpApiEvent,
  JsonValue,
  ReplayBlock,
  ReplayOutcome,
  ReplayTarget,
} from '@btm/shared';
import { FakeTable } from './fake-table.ts';
import { ReplayUnknownKeyError, ReplayUnsupportedError } from './errors.ts';
import { withFakeTable } from './replay-middleware.ts';
import { freezeClock } from './clock.ts';
import { silenceLogs } from './silence.ts';

export interface RunReplayOptions {
  silence?: boolean;
}

export async function runReplay(
  target: ReplayTarget,
  event: HttpApiEvent,
  block: ReplayBlock,
  options?: RunReplayOptions,
): Promise<ReplayOutcome> {
  if (process.env.BTM_REPLAY_ALLOWED !== 'true') {
    throw new AppError('REPLAY_NOT_ALLOWED', 403);
  }

  const table = new FakeTable({ dbTape: block.dbTape, probes: block.probes });
  const start = performance.now();
  const copy = structuredClone(event);
  copy.requestContext.timeEpoch = block.instant.timeEpoch;
  const restoreClock = freezeClock(block.instant.timeEpoch);
  const savedTz = process.env.TZ;
  process.env.TZ = block.instant.tz;
  const restoreLogs = options?.silence === false ? () => undefined : silenceLogs();

  try {
    return await withFakeTable(table, async () => {
      let response: Awaited<ReturnType<ReplayTarget['app']>> | null = null;
      let didThrow = false;
      let thrown: unknown;
      try {
        response = await target.app(copy);
      } catch (error: unknown) {
        didThrow = true;
        thrown = error;
      }

      const ms = Math.round(performance.now() - start);
      if (table.fatal instanceof ReplayUnknownKeyError) {
        return { kind: 'unknown-key', table: table.fatal.table, key: table.fatal.key, ms };
      }
      if (table.fatal instanceof ReplayUnsupportedError) {
        return { kind: 'unsupported', op: table.fatal.op, ms };
      }
      if (didThrow) {
        if (isAppError(thrown)) {
          return {
            kind: 'failure',
            signature: signatureOfError(thrown).signature,
            statusCode: thrown.status,
            response: appErrorResult(thrown),
            assumptions: [...table.assumptions],
            ms,
          };
        }
        return {
          kind: 'failure',
          signature: signatureOfError(thrown).signature,
          statusCode: 500,
          response: crashResult(null),
          assumptions: [...table.assumptions],
          ms,
        };
      }

      if (response === null) {
        return {
          kind: 'failure',
          signature: formatSignature('HTTP_500', null),
          statusCode: 500,
          response: crashResult(null),
          assumptions: [...table.assumptions],
          ms,
        };
      }
      if (response.statusCode >= 500) {
        return {
          kind: 'failure',
          signature: formatSignature(`HTTP_${response.statusCode}`, null),
          statusCode: response.statusCode,
          response,
          assumptions: [...table.assumptions],
          ms,
        };
      }

      const rule = target.btmOptions.expectations?.[copy.routeKey];
      if (rule !== undefined && !rule.holds({
        body: bodyOf(copy),
        response,
        writes: table.writes,
        timeEpoch: block.instant.timeEpoch,
        env: { SOCIETY_TZ: process.env.SOCIETY_TZ },
      })) {
        return {
          kind: 'failure',
          signature: formatSignature(`EXPECTATION_FAILED/${rule.id}`, null),
          statusCode: response.statusCode,
          response,
          assumptions: [...table.assumptions],
          ms,
        };
      }

      return {
        kind: 'pass',
        statusCode: response.statusCode,
        response,
        assumptions: [...table.assumptions],
        ms,
      };
    });
  } finally {
    restoreLogs();
    if (savedTz === undefined) delete process.env.TZ;
    else process.env.TZ = savedTz;
    restoreClock();
  }
}

export function formatReplayLine(outcome: ReplayOutcome, recordedSignature: ErrorSignature): string {
  if (outcome.kind === 'failure') {
    if (outcome.signature === recordedSignature) {
      return `Reproduced: same signature (${outcome.signature})`;
    }
    return `Not reproduced: different failure (${outcome.signature}; recorded ${recordedSignature})`;
  }
  if (outcome.kind === 'pass') {
    return `Not reproduced: the request passed with status ${outcome.statusCode} (recorded ${recordedSignature})`;
  }
  if (outcome.kind === 'unknown-key') {
    return `Inconclusive: the app read a key the capture never saw (${outcome.table} ${outcome.key})`;
  }
  return `Inconclusive: the app used ${outcome.op}, which the replay does not support`;
}

function bodyOf(event: HttpApiEvent): JsonValue | null {
  if (event.body === undefined || event.body === '') {
    return null;
  }
  try {
    return JSON.parse(event.body) as JsonValue;
  } catch {
    return null;
  }
}
