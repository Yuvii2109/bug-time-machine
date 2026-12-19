import { BedrockRuntimeClient } from '@aws-sdk/client-bedrock-runtime';
import { takeDailySlot, safeHandler } from '@btm/node';
import { analyze, wordWithBedrock } from '@btm/causes';
import { app, btmOptions } from '@btm/darwaza-btm';
import type { LambdaHandler } from '@btm/shared';
import { createAnalyzeHandler } from './route.ts';
import { loadTraceItems, putAnalysis } from './store.ts';

const bedrockClient = new BedrockRuntimeClient({ maxAttempts: 1 });

const deps = {
  loadTraceItems,
  putAnalysis,
  takeDailySlot,
  runAnalysis: (capsule: Parameters<typeof analyze>[0]) =>
    analyze(capsule, { app, btmOptions }, {
      analyzerSha: process.env.GIT_SHA ?? 'unknown',
      nowIso: () => new Date().toISOString(),
      zone: process.env.SOCIETY_TZ ?? '',
    }),
  word: (report: Parameters<typeof wordWithBedrock>[0]) =>
    wordWithBedrock(report, {
      client: bedrockClient,
      modelId: process.env.BEDROCK_MODEL_ID ?? '',
    }),
  nowEpochMs: () => Date.now(),
};

export const handler: LambdaHandler = safeHandler('AnalyzeFn', createAnalyzeHandler(deps));
