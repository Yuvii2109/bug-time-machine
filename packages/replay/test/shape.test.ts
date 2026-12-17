import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { CopyShape } from '@btm/shared';
import { applyShape, copyShapeOf } from '../src/index.ts';

// The shapes of rows SH1, SH3 and SH4, used as inputs by SH6 to SH13.
function SH1(): CopyShape {
  return copyShapeOf('Ashok.Bhadra@Example.com', 'email');
}

function SH3(): CopyShape {
  return copyShapeOf(' ASHOK.bhadra@example.COM ', 'email');
}

function SH4(): CopyShape {
  return copyShapeOf('AsHok@example.com', 'email');
}

test('SH1', () => {
  assert.deepEqual(copyShapeOf('Ashok.Bhadra@Example.com', 'email'), {
    prefix: '',
    lead: '',
    trail: '',
    form: 'NFC',
    parts: [
      [{ c: 'title' }, { c: 'title' }],
      [{ c: 'title' }, { c: 'lower' }],
    ],
  });
});

test('SH2', () => {
  const shape = copyShapeOf('ACCT#ashok.bhadra@example.com', 'email');
  assert.equal(shape.prefix, 'ACCT#');
  assert.deepEqual(shape.parts, [
    [{ c: 'lower' }, { c: 'lower' }],
    [{ c: 'lower' }, { c: 'lower' }],
  ]);
});

test('SH3', () => {
  const shape = copyShapeOf(' ASHOK.bhadra@example.COM ', 'email');
  assert.equal(shape.lead, ' ');
  assert.equal(shape.trail, ' ');
  assert.deepEqual(shape.parts, [
    [{ c: 'upper' }, { c: 'lower' }],
    [{ c: 'lower' }, { c: 'upper' }],
  ]);
});

test('SH4', () => {
  const shape = copyShapeOf('AsHok@example.com', 'email');
  assert.deepEqual(shape.parts, [
    [{ c: 'mask', mask: 'UlUll' }],
    [{ c: 'lower' }, { c: 'lower' }],
  ]);
});

test('SH5', () => {
  const shape = copyShapeOf('tanvi_rathod+news@example.org', 'email');
  assert.deepEqual(shape.parts, [
    [{ c: 'lower' }, { c: 'lower' }, { c: 'lower' }],
    [{ c: 'lower' }, { c: 'lower' }],
  ]);
});

test('SH6', () => {
  assert.equal(applyShape('vikram.rao@example.com', SH1(), 'email'), 'Vikram.Rao@Example.com');
});

test('SH7', () => {
  assert.equal(applyShape('ashok.bhadra+news@example.com', SH1(), 'email'), 'Ashok.Bhadra+news@Example.com');
});

test('SH8', () => {
  assert.equal(applyShape('ashok@example.com', SH1(), 'email'), 'Ashok@Example.com');
});

test('SH9', () => {
  assert.equal(applyShape('ashok.bhadra@mail.test', SH1(), 'email'), 'Ashok.Bhadra@Mail.test');
});

test('SH10', () => {
  assert.equal(applyShape('ashok.bhadra42@example.com', SH1(), 'email'), 'Ashok.Bhadra42@Example.com');
});

test('SH11', () => {
  assert.equal(
    applyShape('ashok@example.com', copyShapeOf('ACCT#Ashok.Bhadra@Example.com', 'email'), 'email'),
    'ACCT#Ashok@Example.com',
  );
});

test('SH12', () => {
  assert.equal(applyShape('vikram@example.com', SH4(), 'email'), 'ViKram@example.com');
});

test('SH13', () => {
  assert.equal(applyShape('kiran.rao@example.com', SH3(), 'email'), ' KIRAN.rao@example.COM ');
});
