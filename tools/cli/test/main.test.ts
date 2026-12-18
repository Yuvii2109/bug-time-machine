import { test } from 'node:test';
import assert from 'node:assert/strict';
import { main } from '../src/main.ts';

test('CL4', async (t) => {
  const errs: string[] = [];
  t.mock.method(console, 'error', (...args: unknown[]) => {
    errs.push(args.map(String).join(' '));
  });
  const code = await main(['pull', 'XYZ']);
  assert.equal(code, 2);
  assert.deepEqual(errs, ['pull: XYZ is not a ticket id (32 lowercase hex characters)']);
});

test('MN1', async (t) => {
  const logs: string[] = [];
  const errs: string[] = [];
  t.mock.method(console, 'log', (...args: unknown[]) => {
    logs.push(args.map(String).join(' '));
  });
  t.mock.method(console, 'error', (...args: unknown[]) => {
    errs.push(args.map(String).join(' '));
  });
  const helpCode = await main(['help']);
  assert.equal(helpCode, 0);
  assert.equal(logs.length, 4);

  const unknownCode = await main(['frob']);
  assert.equal(unknownCode, 2);
  assert.deepEqual(errs, ['btm: unknown command "frob". Run: npm run btm -- help']);
});
