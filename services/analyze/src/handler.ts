import { takeDailySlot, safeHandler } from '@btm/node';
import { analyze } from '@btm/causes';
import { app, btmOptions } from '@btm/darwaza-btm';
import type { LambdaHandler } from '@btm/shared';
import { createAnalyzeHandler } from './route.ts';
import { loadTraceItems, putAnalysis } from './store.ts';

const deps = {
  loadTraceItems,
  putAnalysis,
  takeDailySlot,
  runAnalysis: (capsule: Parameters<typeof analyze>[0]) =>
    analyze(capsule, { app, btmOptions }, {
      analyzerSha: process.env.GIT_SHA ?? 'unknown',
      nowIso: () => new Date().toISOString(),
    }),
  word: null,
  nowEpochMs: () => Date.now(),
};

export const handler: LambdaHandler = safeHandler('AnalyzeFn', createAnalyzeHandler(deps));
