import { test } from 'node:test';
import assert from 'node:assert/strict';
import { freezeClock } from '../src/index.ts';

test('CLK1', () => {
  const restore = freezeClock(1797517800000);
  try { assert.equal(Date.now(), 1797517800000); } finally { restore(); }
});

test('CLK2', () => {
  const restore = freezeClock(1797517800000);
  try { assert.equal(new Date().toISOString(), '2026-12-17T14:30:00.000Z'); } finally { restore(); }
});

test('CLK3', () => {
  const restore = freezeClock(1797517800000);
  try { assert.equal(new Date(0).getTime(), 0); assert.equal(Date.UTC(2026, 11, 17), 1797465600000); } finally { restore(); }
});

test('CLK4', () => {
  const restore = freezeClock(1797517800000);
  try { assert.equal(new Date() instanceof Date, true); } finally { restore(); }
});

test('CLK5', () => {
  const restore = freezeClock(1797517800000);
  try { assert.equal(Date.parse('2026-12-17T00:00:00.000Z'), 1797465600000); } finally { restore(); }
});

test('CLK6', () => {
  const saved = Date;
  const restore = freezeClock(1797517800000);
  try { restore(); assert.equal(Date === saved, true); } finally { globalThis.Date = saved; }
});
