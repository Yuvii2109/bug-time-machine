import { test } from 'node:test';
import assert from 'node:assert/strict';
import { silenceLogs } from '../src/index.ts';

test('SL1', () => {
  const saved = console.log;
  const restore = silenceLogs();
  try { assert.notEqual(console.log, saved); } finally { restore(); }
  assert.equal(console.log, saved);
});

test('SL2', () => {
  const savedOut = process.stdout.write;
  const savedErr = process.stderr.write;
  const restore = silenceLogs();
  try {
    assert.notEqual(process.stdout.write, savedOut);
    assert.notEqual(process.stderr.write, savedErr);
  } finally { restore(); }
  assert.equal(process.stdout.write, savedOut);
  assert.equal(process.stderr.write, savedErr);
});

test('SL3', () => {
  const saved = [console.info, console.warn, console.error, console.debug, console.trace];
  const restore = silenceLogs();
  try {
    assert.notEqual(console.info, saved[0]);
    assert.notEqual(console.warn, saved[1]);
    assert.notEqual(console.error, saved[2]);
    assert.notEqual(console.debug, saved[3]);
    assert.notEqual(console.trace, saved[4]);
  } finally { restore(); }
  assert.equal(console.info, saved[0]);
  assert.equal(console.warn, saved[1]);
  assert.equal(console.error, saved[2]);
  assert.equal(console.debug, saved[3]);
  assert.equal(console.trace, saved[4]);
});
