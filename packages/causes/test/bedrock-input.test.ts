import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { CauseReport } from '@btm/shared';
import { BEDROCK_SYSTEM_PROMPT, bedrockInputOf } from '../src/bedrock.ts';

function readH(): CauseReport {
  return JSON.parse(
    readFileSync(import.meta.dirname + '/../../../fixtures/reports/hero.sample.json', 'utf8'),
  ) as CauseReport;
}

test('BP1', () => {
  assert.equal(
    BEDROCK_SYSTEM_PROMPT,
    'You rewrite test results for a product team. Write at most 2 short plain sentences. Use only facts in the JSON you are given. Do not add numbers. Never use the words proven, proof, whenever, guarantee or anonymous. Say "in every replay" instead of "always". No markdown.',
  );
});

test('BI1', () => {
  const H = readH();
  assert.ok(H.wording !== null);
  assert.deepEqual(bedrockInputOf(H), H.wording.input);
});

test('BI2', () => {
  const H = readH();
  const serialized = JSON.stringify(bedrockInputOf(H));
  assert.equal(serialized.includes('@'), false);
  assert.equal(serialized.toLowerCase().includes('ashok'), false);
});
