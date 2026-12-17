import { test } from 'node:test';
import type { TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { AppError, jsonResult } from '@btm/shared';
import type { AppHandler, HttpResult, LambdaContextLike } from '@btm/shared';
import { safeHandler } from '../src/safe-handler.ts';
import { appEvent } from './fixtures/events.ts';

type Write = (chunk: string | Uint8Array, ...rest: unknown[]) => boolean;
const LAMBDA_CONTEXT: LambdaContextLike = { awsRequestId: 'test-1', functionName: 'BtmApiFn' };

function captureBtmLines(t: TestContext): string[] {
  const lines: string[] = [];
  const original = process.stdout.write.bind(process.stdout) as Write;
  t.mock.method(process.stdout, 'write', (chunk: string | Uint8Array, ...rest: unknown[]): boolean => {
    if (typeof chunk === 'string' && chunk.startsWith('{"tag":"BTM_')) {
      lines.push(chunk);
      return true;
    }
    return original(chunk, ...rest);
  });
  return lines;
}

function run(inner: AppHandler): Promise<HttpResult> {
  return safeHandler('BtmApiFn', inner)(appEvent('GET /api/btm/tickets/{id}', undefined), LAMBDA_CONTEXT);
}

test('SA1 an AppError becomes its 4xx body, with no log line', async (t) => {
  const lines = captureBtmLines(t);
  const res = await run(() => Promise.reject(new AppError('BAD_ID', 400)));
  assert.equal(res.statusCode, 400);
  assert.equal(res.body, '{"code":"BAD_ID","message":"That id is not valid"}');
  assert.deepEqual(lines, []);
});

test('SA2 any other throw becomes a 500 and one BTM_ERROR line without the message', async (t) => {
  const lines = captureBtmLines(t);
  const res = await run(() => Promise.reject(new TypeError('secret-marker')));
  assert.equal(res.statusCode, 500);
  assert.equal(res.body, '{"message":"Something went wrong"}');
  assert.equal(lines.length, 1);
  const line = JSON.parse(lines[0] ?? '') as { tag: string; fn: string; signature: string };
  assert.equal(line.tag, 'BTM_ERROR');
  assert.equal(line.fn, 'BtmApiFn');
  assert.equal(line.signature.startsWith('TypeError @ '), true);
  assert.equal((lines[0] ?? '').includes('secret-marker'), false);
});

test('SA3 a normal result passes through, with no log line', async (t) => {
  const lines = captureBtmLines(t);
  const res = await run(() => Promise.resolve(jsonResult(200, { ok: true })));
  assert.equal(res.statusCode, 200);
  assert.equal(res.body, '{"ok":true}');
  assert.deepEqual(lines, []);
});
