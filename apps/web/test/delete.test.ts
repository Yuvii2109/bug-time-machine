/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { afterDelete, consentDeleteText } from '../src/ticket/delete.ts';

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

test('DL6', () => {
  assert.equal(consentDeleteText({ deleted: 3 }), 'Deleted.');
});

test('DL7', () => {
  assert.equal(
    consentDeleteText({ deleted: 0 }),
    'Nothing was deleted. It is pinned for the playground or already gone.',
  );
});

test('DL8', () => {
  assert.equal(consentDeleteText(null), 'Could not delete. Try again.');
});
