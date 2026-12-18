import { CONTROL_RUNS, NAMES_PER_FLIP, VERDICT_TEXT } from '@btm/shared';
import { classify, runVariant } from './runner.ts';
import type {
  Capsule,
  CauseReport,
  ReplayOutcome,
  ReplayTarget,
  Verdict,
} from '@btm/shared';

export interface AnalyzeOptions {
  analyzerSha: string;
  nowIso: () => string;
  budgetMs?: number;
  zone?: string;
}

export async function analyze(
  capsule: Capsule,
  target: ReplayTarget,
  options: AnalyzeOptions,
): Promise<CauseReport> {
  const start = performance.now();
  const field = pickField(capsule);
  const controls: ReplayOutcome[] = [];
  for (let index = 0; index < CONTROL_RUNS; index += 1) {
    controls.push(await runVariant(target, capsule));
  }

  const classified = controls.map((outcome) => classify(outcome, capsule.signature));
  const sameFailure = classified.filter((outcome) => outcome === 'same-failure').length;
  const verdict = verdictOf(capsule, options.analyzerSha, controls, sameFailure);
  const createdAt = options.nowIso();
  const control = { runs: CONTROL_RUNS, sameFailure, signature: capsule.signature };

  return {
    v: 1,
    traceId: capsule.traceId,
    spanId: capsule.spanId,
    field,
    verdict,
    verdictText: VERDICT_TEXT[verdict],
    createdAt,
    sha: {
      capsule: capsule.gitSha,
      analyzer: options.analyzerSha,
      same: capsule.gitSha === options.analyzerSha,
    },
    control,
    namesPerFlip: NAMES_PER_FLIP,
    totalReplays: CONTROL_RUNS,
    rows: [],
    rules: [],
    headline: [],
    sentence: '',
    linkDiff: null,
    probeLine: null,
    notTested: [],
    clock: null,
    honest: null,
    wording: null,
    ms: Math.round(performance.now() - start),
  };
}

export function pickField(capsule: Capsule): string {
  for (const standIn of capsule.standIns) {
    if (standIn.kind !== 'email') continue;
    const input = standIn.copies.find((copy) => copy.role === 'input');
    if (input !== undefined) return input.path;
  }
  return '';
}

function verdictOf(
  capsule: Capsule,
  analyzerSha: string,
  controls: readonly ReplayOutcome[],
  sameFailure: number,
): Verdict {
  if (sameFailure === CONTROL_RUNS) return 'reproduced';
  if (capsule.gitSha !== analyzerSha) return 'code-changed';
  if (controls.some((outcome) => outcome.kind === 'unsupported')) return 'unsupported-db-op';
  if (controls.some((outcome) => outcome.kind === 'unknown-key')) return 'inconclusive-unknown-key';
  if (controls.some((outcome, index) => index > 0 && !sameOutcome(outcome, controls[0]))) return 'flaky';
  return 'needs-real-value';
}

function sameOutcome(left: ReplayOutcome, right: ReplayOutcome | undefined): boolean {
  if (right === undefined || left.kind !== right.kind) return false;
  if (left.kind === 'failure' && right.kind === 'failure') {
    return left.signature === right.signature && left.statusCode === right.statusCode;
  }
  if (left.kind === 'pass' && right.kind === 'pass') {
    return left.statusCode === right.statusCode;
  }
  return true;
}
