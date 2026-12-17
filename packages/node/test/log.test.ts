import { test } from 'node:test';
import type { TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { writeLogLine } from '../src/log.ts';

type Write = (chunk: string | Uint8Array, ...rest: unknown[]) => boolean;

function captureBtmLines(t: TestContext, throwOnBtm: boolean): string[] {
  const lines: string[] = [];
  const original = process.stdout.write.bind(process.stdout) as Write;
  t.mock.method(process.stdout, 'write', (chunk: string | Uint8Array, ...rest: unknown[]): boolean => {
    if (typeof chunk === 'string' && chunk.startsWith('{"tag":"BTM_')) {
      if (throwOnBtm) throw new Error('stdout closed');
      lines.push(chunk);
      return true;
    }
    return original(chunk, ...rest);
  });
  return lines;
}

test('LG1 writes the line as one JSON line', (t) => {
  const lines = captureBtmLines(t, false);
  writeLogLine({ tag: 'BTM_ERROR', fn: 'AppFn', signature: 'HTTP_502 @ unknown' });
  assert.deepEqual(lines, ['{"tag":"BTM_ERROR","fn":"AppFn","signature":"HTTP_502 @ unknown"}\n']);
});

test('LG2 a throw from stdout is ignored', (t) => {
  captureBtmLines(t, true);
  assert.equal(writeLogLine({ tag: 'BTM_ERROR', fn: 'AppFn', signature: 'HTTP_502 @ unknown' }), undefined);
});
