import type { Capsule, CauseReport, ReplayTarget } from '@btm/shared';

export interface AnalyzeOptions {
  analyzerSha: string;
  nowIso: () => string;
  budgetMs?: number;
  zone?: string;
}

export function analyze(
  capsule: Capsule,
  target: ReplayTarget,
  options: AnalyzeOptions,
): Promise<CauseReport> {
  void capsule;
  void target;
  void options;
  throw new Error('not implemented');
}

export function pickField(capsule: Capsule): string {
  void capsule;
  throw new Error('not implemented');
}
