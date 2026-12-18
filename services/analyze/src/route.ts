import type { AppHandler, BedrockWording, Capsule, CauseReport, Item } from '@btm/shared';

export interface AnalyzeDeps {
  loadTraceItems: (traceId: string) => Promise<Item[]>;
  putAnalysis: (report: CauseReport, expiresAt: number, nowEpochMs: number) => Promise<void>;
  takeDailySlot: (kind: 'analyses', nowEpochMs: number) => Promise<boolean>;
  runAnalysis: (capsule: Capsule) => Promise<CauseReport>;
  word: ((report: CauseReport) => Promise<BedrockWording>) | null;
  nowEpochMs: () => number;
}

export function createAnalyzeHandler(deps: AnalyzeDeps): AppHandler {
  throw new Error('not implemented');
}
