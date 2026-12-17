import type { ErrorSignature, HttpApiEvent, ReplayBlock, ReplayOutcome, ReplayTarget } from '@btm/shared';

export interface RunReplayOptions {
  silence?: boolean;
}

export function runReplay(
  target: ReplayTarget,
  event: HttpApiEvent,
  block: ReplayBlock,
  options?: RunReplayOptions,
): Promise<ReplayOutcome> {
  throw new Error('not implemented');
}

export function formatReplayLine(outcome: ReplayOutcome, recordedSignature: ErrorSignature): string {
  throw new Error('not implemented');
}
