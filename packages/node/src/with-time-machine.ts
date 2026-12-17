import type { AppHandler, BtmCrashLine, Capsule, LambdaHandler, RawCapture, ShadowProbe, ValueKind, WithTimeMachineOptions } from '@btm/shared';
import type { RawDbCall } from './context.ts';

/** The same wrapper with its side effects passed in, so tests can use fakes. withTimeMachine = createWithTimeMachine(<real deps>). */
export interface TimeMachineDeps {
  runProbes: (calls: readonly RawDbCall[], options: WithTimeMachineOptions) => Promise<ShadowProbe[]>;
  fakeCapsule: (raw: RawCapture, options: { key: Uint8Array; valueKinds?: Record<string, ValueKind> }) => Capsule;
  writeCapsule: (capsule: Capsule, nowEpochMs: number) => Promise<BtmCrashLine['reason']>;
  randomKey: () => Uint8Array;            // real: randomBytes(32) from node:crypto, a new key per capture
  nowEpochMs: () => number;               // real: Date.now
}

export function createWithTimeMachine(deps: TimeMachineDeps): (app: AppHandler, options: WithTimeMachineOptions) => LambdaHandler {
  throw new Error('not implemented');
}

export function withTimeMachine(app: AppHandler, options: WithTimeMachineOptions): LambdaHandler {
  throw new Error('not implemented');
}
