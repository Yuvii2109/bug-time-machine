import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BedrockRuntimeClient } from '@aws-sdk/client-bedrock-runtime';
import type { ConverseCommandOutput } from '@aws-sdk/client-bedrock-runtime';
import type { CauseReport, BedrockWording } from '@btm/shared';
import { BEDROCK_SYSTEM_PROMPT, wordWithBedrock } from '../src/bedrock.ts';

const REPLY = 'In every replay, sign-in failed when the email had a capital letter or a space at either end, and worked when it was all lowercase. Users whose browser fills in capitals can\'t sign in.';

function readH(): CauseReport {
  return JSON.parse(
    readFileSync(import.meta.dirname + '/../../../fixtures/reports/hero.sample.json', 'utf8'),
  ) as CauseReport;
}

function fakeClient(
  output: ConverseCommandOutput['output'],
  recorded: { input: Record<string, unknown> | null; commandName: string | undefined },
): BedrockRuntimeClient {
  const client = new BedrockRuntimeClient({
    region: 'ap-southeast-2',
    credentials: { accessKeyId: 'test', secretAccessKey: 'test' },
  });
  type Middleware = Parameters<typeof client.middlewareStack.add>[0];
  const add = client.middlewareStack.add.bind(client.middlewareStack) as unknown as (
    middleware: Middleware,
    options: { step: 'initialize'; name: string; priority: 'high' },
  ) => void;
  add(((next, context) => async (args) => {
    void next;
    recorded.input = args.input as Record<string, unknown>;
    recorded.commandName = context.commandName;
    return Promise.resolve({ output, response: {} });
  }) as unknown as Middleware, {
    step: 'initialize',
    name: 'fakeConverse',
    priority: 'high',
  });
  return client;
}

function outputOf(reply: string): ConverseCommandOutput['output'] {
  return {
    message: { role: 'assistant', content: [{ text: reply }] },
    stopReason: 'end_turn',
    usage: { inputTokens: 1, outputTokens: 1, totalTokens: 2 },
    metrics: { latencyMs: 1 },
  };
}

test('BW1', async () => {
  const H = readH();
  assert.ok(H.wording !== null);
  const W: BedrockWording = H.wording;
  assert.ok(typeof W.reply === 'string');
  const recorded = { input: null, commandName: undefined };
  const wording = await wordWithBedrock(H, {
    client: fakeClient(outputOf(W.reply), recorded),
    modelId: 'test-model',
  });
  assert.equal(wording.modelId, 'test-model');
  assert.deepEqual(wording.input, W.input);
  assert.equal(wording.reply, W.reply);
  assert.equal(wording.accepted, true);
  assert.equal(wording.rejectedBecause, null);
  assert.equal(wording.shown, W.reply);
  assert.equal(typeof wording.ms, 'number');
});

test('BW2', async () => {
  const H = readH();
  const recorded = { input: null, commandName: undefined };
  const wording = await wordWithBedrock(H, {
    client: fakeClient(outputOf('This proves that capitals break sign-in.'), recorded),
    modelId: 'test-model',
  });
  assert.equal(wording.reply, 'This proves that capitals break sign-in.');
  assert.equal(wording.accepted, false);
  assert.equal(wording.rejectedBecause, "word 'proves' is not allowed");
  assert.equal(wording.shown, H.sentence);
});

test('BW3', async () => {
  const H = readH();
  const client = new BedrockRuntimeClient({
    region: 'ap-southeast-2',
    credentials: { accessKeyId: 'test', secretAccessKey: 'test' },
  });
  type Middleware = Parameters<typeof client.middlewareStack.add>[0];
  const add = client.middlewareStack.add.bind(client.middlewareStack) as unknown as (
    middleware: Middleware,
    options: { step: 'initialize'; name: string; priority: 'high' },
  ) => void;
  add((() => new Promise(() => {})) as unknown as Middleware, {
    step: 'initialize',
    name: 'fakeConverse',
    priority: 'high',
  });
  const wording = await wordWithBedrock(H, { client, modelId: 'test-model', timeoutMs: 50 });
  assert.equal(wording.reply, null);
  assert.equal(wording.accepted, false);
  assert.equal(wording.rejectedBecause, 'timeout after 50 ms');
  assert.equal(wording.shown, H.sentence);
});

test('BW4', async () => {
  const H = readH();
  const client = new BedrockRuntimeClient({
    region: 'ap-southeast-2',
    credentials: { accessKeyId: 'test', secretAccessKey: 'test' },
  });
  type Middleware = Parameters<typeof client.middlewareStack.add>[0];
  const add = client.middlewareStack.add.bind(client.middlewareStack) as unknown as (
    middleware: Middleware,
    options: { step: 'initialize'; name: string; priority: 'high' },
  ) => void;
  add((() => Promise.reject(Object.assign(new Error('denied'), { name: 'AccessDeniedException' }))) as unknown as Middleware, {
    step: 'initialize',
    name: 'fakeConverse',
    priority: 'high',
  });
  const wording = await wordWithBedrock(H, { client, modelId: 'test-model' });
  assert.equal(wording.reply, null);
  assert.equal(wording.accepted, false);
  assert.equal(wording.rejectedBecause, 'error AccessDeniedException');
  assert.equal(wording.shown, H.sentence);
});

test('BW5', async () => {
  const H = readH();
  assert.ok(H.wording !== null);
  const W: BedrockWording = H.wording;
  assert.ok(typeof W.reply === 'string');
  const recorded = { input: null, commandName: undefined };
  const client = fakeClient(outputOf(W.reply), recorded);
  await wordWithBedrock(H, { client, modelId: 'test-model' });
  assert.equal(recorded.commandName, 'ConverseCommand');
  assert.deepEqual(recorded.input, {
    modelId: 'test-model',
    system: [{ text: BEDROCK_SYSTEM_PROMPT }],
    messages: [{ role: 'user', content: [{ text: JSON.stringify(W.input) }] }],
    inferenceConfig: { maxTokens: 200, temperature: 0 },
  });
});
