import { ConverseCommand } from '@aws-sdk/client-bedrock-runtime';
import type { BedrockRuntimeClient, ConverseCommandOutput } from '@aws-sdk/client-bedrock-runtime';
import {
  BEDROCK_MAX_TOKENS,
  BEDROCK_TEMPERATURE,
  BEDROCK_TIMEOUT_MS,
  type BedrockInput,
  type BedrockWording,
  type CauseReport,
} from '@btm/shared';
import { checkWording } from './checker.ts';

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

export async function wordWithBedrock(report: CauseReport, deps: WordingDeps): Promise<BedrockWording> {
  const input = bedrockInputOf(report);
  const started = performance.now();
  const timeoutMs = deps.timeoutMs ?? BEDROCK_TIMEOUT_MS;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let outcome: {
    reply: string | null;
    accepted: boolean;
    rejectedBecause: string | null;
  };

  const abortPromise = new Promise<never>((_, reject) => {
    const rejectOnAbort = () => reject(new Error('request aborted'));
    controller.signal.addEventListener('abort', rejectOnAbort, { once: true });
  });

  try {
    const command = new ConverseCommand({
      modelId: deps.modelId,
      system: [{ text: BEDROCK_SYSTEM_PROMPT }],
      messages: [{ role: 'user', content: [{ text: JSON.stringify(input) }] }],
      inferenceConfig: {
        maxTokens: BEDROCK_MAX_TOKENS,
        temperature: BEDROCK_TEMPERATURE,
      },
    });
    const request = deps.client.send(command, { abortSignal: controller.signal });
    void request.catch(() => undefined);
    const response: ConverseCommandOutput = await Promise.race([request, abortPromise]);
    const content = response.output?.message?.content ?? [];
    const textBlock = content.find((block) => typeof block.text === 'string');
    const reply = textBlock?.text ?? null;
    const { accepted, rejectedBecause } = checkWording(reply, input);
    outcome = { reply, accepted, rejectedBecause };
  } catch (error: unknown) {
    outcome = {
      reply: null,
      accepted: false,
      rejectedBecause: controller.signal.aborted
        ? `timeout after ${timeoutMs} ms`
        : `error ${error instanceof Error ? error.name : 'NonError'}`,
    };
  } finally {
    clearTimeout(timer);
  }

  return {
    modelId: deps.modelId,
    input,
    ...outcome,
    shown: outcome.accepted && outcome.reply !== null ? outcome.reply : report.sentence,
    ms: Math.round(performance.now() - started),
  };
}
