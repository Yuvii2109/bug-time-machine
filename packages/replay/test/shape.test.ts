import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { CopyShape } from '@btm/shared';
import { applyShape, copyShapeOf } from '../src/index.ts';

const SH1: CopyShape = {
  prefix: '', lead: '', trail: '', form: 'NFC',
  parts: [[{ c: 'title' }, { c: 'title' }], [{ c: 'title' }, { c: 'lower' }]],
};
const SH3: CopyShape = {
  prefix: '', lead: ' ', trail: ' ', form: 'NFC',
  parts: [[{ c: 'upper' }, { c: 'lower' }], [{ c: 'lower' }, { c: 'upper' }]],
};
const SH4: CopyShape = {
  prefix: '', lead: '', trail: '', form: 'NFC',
  parts: [[{ c: 'mask', mask: 'UlUll' }], [{ c: 'lower' }, { c: 'lower' }]],
};

test('SH1', () => assert.deepEqual(copyShapeOf('Ashok.Bhadra@Example.com', 'email'), SH1));
test('SH2', () => assert.deepEqual(copyShapeOf('ACCT#ashok.bhadra@example.com', 'email'), {
  prefix: 'ACCT#', lead: '', trail: '', form: 'NFC',
  parts: [[{ c: 'lower' }, { c: 'lower' }], [{ c: 'lower' }, { c: 'lower' }]],
}));
test('SH3', () => assert.deepEqual(copyShapeOf(' ASHOK.bhadra@example.COM ', 'email'), SH3));
test('SH4', () => assert.deepEqual(copyShapeOf('AsHok@example.com', 'email'), SH4));
test('SH5', () => assert.deepEqual(copyShapeOf('tanvi_rathod+news@example.org', 'email'), {
  prefix: '', lead: '', trail: '', form: 'NFC',
  parts: [[{ c: 'lower' }, { c: 'lower' }, { c: 'lower' }], [{ c: 'lower' }, { c: 'lower' }]],
}));
test('SH6', () => assert.equal(applyShape('vikram.rao@example.com', SH1, 'email'), 'Vikram.Rao@Example.com'));
test('SH7', () => assert.equal(applyShape('ashok.bhadra+news@example.com', SH1, 'email'), 'Ashok.Bhadra+news@Example.com'));
test('SH8', () => assert.equal(applyShape('ashok@example.com', SH1, 'email'), 'Ashok@Example.com'));
test('SH9', () => assert.equal(applyShape('ashok.bhadra@mail.test', SH1, 'email'), 'Ashok.Bhadra@Mail.test'));
test('SH10', () => assert.equal(applyShape('ashok.bhadra42@example.com', SH1, 'email'), 'Ashok.Bhadra42@Example.com'));
test('SH11', () => assert.equal(applyShape('ashok@example.com', copyShapeOf('ACCT#Ashok.Bhadra@Example.com', 'email'), 'email'), 'ACCT#Ashok@Example.com'));
test('SH12', () => assert.equal(applyShape('vikram@example.com', SH4, 'email'), 'ViKram@example.com'));
test('SH13', () => assert.equal(applyShape('kiran.rao@example.com', SH3, 'email'), ' KIRAN.rao@example.COM '));
