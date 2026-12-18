import type { BedrockRuntimeClient } from '@aws-sdk/client-bedrock-runtime';
import type { BedrockInput, BedrockWording, CauseReport } from '@btm/shared';

export const BEDROCK_SYSTEM_PROMPT = 'You rewrite test results for a product team. Write at most 2 short plain sentences. Use only facts in the JSON you are given. Do not add numbers. Never use the words proven, proof, whenever, guarantee or anonymous. Say "in every replay" instead of "always". No markdown.';

export function bedrockInputOf(report: CauseReport): BedrockInput {
  const field = report.field.split('.').at(-1) ?? '';
  return {
    field,
    verdict: report.verdict,
    rows: report.rows
      .filter((row) => row.runs > 0)
      .map((row) => ({
        change: row.label,
        failed: row.failed,
        runs: row.runs,
        note: row.note,
      })),
    headline: report.headline,
    linkDiff: report.linkDiff,
  };
}

export interface WordingDeps {
  client: BedrockRuntimeClient;
  modelId: string;
  timeoutMs?: number;
}

export function wordWithBedrock(report: CauseReport, deps: WordingDeps): Promise<BedrockWording> {
  throw new Error('not implemented');
}
