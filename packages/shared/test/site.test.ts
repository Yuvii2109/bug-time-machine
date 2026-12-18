import { test } from 'node:test';
import assert from 'node:assert/strict';
import { siteFromStack } from '../src/site.ts';

function stack(...lines: string[]): string {
  return ['AppError: x', ...lines.map((line) => `    ${line}`)].join('\n');
}

test('SF1', () => assert.deepEqual(siteFromStack(stack('at new AppError (file:///var/task/packages/shared/src/errors.ts:9:5)', 'at signIn (file:///var/task/apps/darwaza-api/src/auth/signin.ts:14:11)')), { fn: 'signIn', path: 'apps/darwaza-api/src/auth/signin.ts', line: 14 }));
test('SF2', () => assert.deepEqual(siteFromStack(stack('at signIn (file:///Users/dev/code/btm/apps/darwaza-api/src/auth/signin.ts:14:11)')), { fn: 'signIn', path: 'apps/darwaza-api/src/auth/signin.ts', line: 14 }));
test('SF3', () => assert.deepEqual(siteFromStack(stack('at signIn (file:///C:/code/btm/apps/darwaza-api/src/auth/signin.ts:14:11)')), { fn: 'signIn', path: 'apps/darwaza-api/src/auth/signin.ts', line: 14 }));
test('SF4', () => assert.deepEqual(siteFromStack(stack(String.raw`at getMe (C:\code\btm\apps\darwaza-api\src\me.ts:31:29)`)), { fn: 'getMe', path: 'apps/darwaza-api/src/me.ts', line: 31 }));
test('SF5', () => assert.deepEqual(siteFromStack(stack('at getMe (file:///Users/dev/my%20code/btm/apps/darwaza-api/src/me.ts:31:29)')), { fn: 'getMe', path: 'apps/darwaza-api/src/me.ts', line: 31 }));
test('SF6', () => assert.deepEqual(siteFromStack(stack('at file:///var/task/apps/darwaza-api/src/router.ts:20:9')), { fn: '<anonymous>', path: 'apps/darwaza-api/src/router.ts', line: 20 }));
test('SF7', () => assert.deepEqual(siteFromStack(stack('at signIn (file:///Users/dev/packages/btm/apps/darwaza-api/src/auth/signin.ts:14:11)')), { fn: 'signIn', path: 'apps/darwaza-api/src/auth/signin.ts', line: 14 }));
test('SF8', () => assert.equal(siteFromStack(stack('at node:internal/process/task_queues:95:5', 'at async Promise.all (index 0)')), null));
test('SF9', () => assert.equal(siteFromStack(stack('at signIn (file:///var/task/handler.mjs:812:11)')), null));
test('SF10', () => assert.deepEqual(siteFromStack(stack('at signIn (file:///Users/dev/code/btm/packages/causes/test/fixtures/hero-handler.ts:14:11)', 'at runReplay (file:///Users/dev/code/btm/packages/replay/src/run-replay.ts:40:7)')), { fn: 'signIn', path: 'packages/causes/test/fixtures/hero-handler.ts', line: 14 }));
test('SF11', () => assert.equal(siteFromStack(stack('at runReplay (file:///var/task/packages/replay/src/run-replay.ts:40:7)', 'at handler (file:///var/task/services/analyze/src/handler.ts:12:3)')), null));
test('SF12', () => assert.equal(siteFromStack(undefined), null));
test('SF13', () => assert.deepEqual(siteFromStack(stack('at new AppError (file:///Users/dev/code/btm/darwaza/apps/darwaza-api/src/errors.ts:9:5)', 'at signIn (file:///Users/dev/code/btm/darwaza/apps/darwaza-api/src/auth/signin.ts:14:11)')), { fn: 'signIn', path: 'apps/darwaza-api/src/auth/signin.ts', line: 14 }));
test('SF14', () => assert.equal(siteFromStack(stack('at handler (file:///var/task/apps/darwaza-btm/src/handler.ts:20:5)')), null));
test('a path that fails to decode keeps its text instead of losing the frame', () => assert.deepEqual(siteFromStack(stack('at signIn (file:///Users/dev/100%E0/btm/apps/darwaza-api/src/auth/signin.ts:14:11)')), { fn: 'signIn', path: 'apps/darwaza-api/src/auth/signin.ts', line: 14 }));
