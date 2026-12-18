import { eventFromCapsule, replayBlockOf, runReplay } from '@btm/replay';
import type { ErrorSignature, Outcome, ReplayOutcome, ReplayTarget, Capsule } from '@btm/shared';

export function runVariant(target: ReplayTarget, capsule: Capsule): Promise<ReplayOutcome> {
  return runReplay(target, eventFromCapsule(capsule), replayBlockOf(capsule), { silence: true });
}

export function classify(outcome: ReplayOutcome, recordedSignature: ErrorSignature): Outcome {
  if (outcome.kind === 'failure') {
    return outcome.signature === recordedSignature ? 'same-failure' : 'different-failure';
  }
  if (outcome.kind === 'pass') return 'pass';
  return 'inconclusive';
}
