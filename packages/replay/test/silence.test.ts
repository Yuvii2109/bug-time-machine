import { test } from 'node:test';
import assert from 'node:assert/strict';
import { silenceLogs } from '../src/index.ts';

function readProperty<T extends object, K extends keyof T>(object: T, key: K): T[K] {
  return Reflect.get(object, key);
}

test('SL1', () => {
  const saved = console.log;
  const restore = silenceLogs();
  try { assert.notEqual(console.log, saved); } finally { restore(); }
  assert.equal(console.log, saved);
});

test('SL2', () => {
  const originalOut = readProperty(process.stdout, 'write');
  const originalErr = readProperty(process.stderr, 'write');
  const restore = silenceLogs();
  try {
    assert.notEqual(readProperty(process.stdout, 'write'), originalOut);
    assert.notEqual(readProperty(process.stderr, 'write'), originalErr);
  } finally { restore(); }
  assert.equal(readProperty(process.stdout, 'write'), originalOut);
  assert.equal(readProperty(process.stderr, 'write'), originalErr);
});

test('SL3', () => {
  const saved = {
    info: readProperty(console, 'info'),
    warn: readProperty(console, 'warn'),
    error: readProperty(console, 'error'),
    debug: readProperty(console, 'debug'),
    trace: readProperty(console, 'trace'),
  };
  const restore = silenceLogs();
  try {
    assert.notEqual(readProperty(console, 'info'), saved.info);
    assert.notEqual(readProperty(console, 'warn'), saved.warn);
    assert.notEqual(readProperty(console, 'error'), saved.error);
    assert.notEqual(readProperty(console, 'debug'), saved.debug);
    assert.notEqual(readProperty(console, 'trace'), saved.trace);
  } finally { restore(); }
  assert.equal(readProperty(console, 'info'), saved.info);
  assert.equal(readProperty(console, 'warn'), saved.warn);
  assert.equal(readProperty(console, 'error'), saved.error);
  assert.equal(readProperty(console, 'debug'), saved.debug);
  assert.equal(readProperty(console, 'trace'), saved.trace);
});
