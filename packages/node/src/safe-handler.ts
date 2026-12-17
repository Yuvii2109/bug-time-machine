import type { AppHandler, LambdaHandler } from '@btm/shared';

export function safeHandler(fn: 'BtmApiFn' | 'AnalyzeFn' | 'ControlFn', inner: AppHandler): LambdaHandler {
  throw new Error('not implemented');
}
