import { appErrorResult, crashResult, isAppError, signatureOfError } from '@btm/shared';
import type { AppHandler, HttpResult, LambdaHandler } from '@btm/shared';
import { writeLogLine } from './log.ts';

function failedResult(fn: 'BtmApiFn' | 'AnalyzeFn' | 'ControlFn', err: unknown): HttpResult {
  try {
    if (isAppError(err)) return appErrorResult(err);
    writeLogLine({ tag: 'BTM_ERROR', fn, signature: signatureOfError(err).signature });
  } catch {
    // Building the error result must never throw either.
  }
  return crashResult(null);
}

/** Wraps BtmApiFn, AnalyzeFn and ControlFn: an AppError becomes its 4xx body, anything else a 500 and one BTM_ERROR line. Never throws. */
export function safeHandler(fn: 'BtmApiFn' | 'AnalyzeFn' | 'ControlFn', inner: AppHandler): LambdaHandler {
  return async (event) => {
    try {
      return await inner(event);
    } catch (err) {
      return failedResult(fn, err);
    }
  };
}
