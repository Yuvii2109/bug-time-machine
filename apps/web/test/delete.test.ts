/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { afterDelete } from '../src/ticket/delete.ts';

test('DL1', () => {
  assert.equal(afterDelete(3, 404), 'gone');
});

test('DL2', () => {
  assert.equal(afterDelete(0, 200), 'pinned');
});

test('DL3', () => {
  assert.equal(afterDelete(2, 200), 'refreshed');
});

test('DL4', () => {
  assert.equal(afterDelete(0, 404), 'gone');
});

test('DL5', () => {
  assert.equal(afterDelete(3, 500), 'error');
});
