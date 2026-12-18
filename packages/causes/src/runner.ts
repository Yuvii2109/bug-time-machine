import type { ErrorSignature, Outcome, ReplayOutcome, ReplayTarget, Capsule } from '@btm/shared';

export function runVariant(target: ReplayTarget, capsule: Capsule): Promise<ReplayOutcome> {
  void target;
  void capsule;
  throw new Error('not implemented');
}

export function classify(outcome: ReplayOutcome, recordedSignature: ErrorSignature): Outcome {
  void outcome;
  void recordedSignature;
  throw new Error('not implemented');
}
