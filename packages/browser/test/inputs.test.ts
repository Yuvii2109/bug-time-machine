import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Episode } from '@btm/shared';
import type { TargetSource } from '../src/targets.ts';
import { fieldKindOf, inputStepOf, isSecretField } from '../src/inputs.ts';

function src(tag: string, attrs: Record<string, string>): TargetSource {
  return {
    tagName: tag,
    getAttribute: (n: string) => (Object.hasOwn(attrs, n) ? (attrs[n] ?? null) : null),
  };
}

const EMAIL_SRC = src('INPUT', {
  type: 'email',
  autocomplete: 'email',
  name: 'email',
  'aria-label': 'Email',
  'data-testid': 'signin-email',
});

function readE(): Episode {
  return JSON.parse(
    readFileSync(fileURLToPath(new URL('../../../fixtures/episodes/hero.sample.json', import.meta.url)), 'utf8'),
  ) as Episode;
}

function IK11() {
  return inputStepOf(EMAIL_SRC, 'Tanvi.Rathod@Outlook.com', { pasted: 0, edits: 1 }, 6020);
}

test('IK1', () => {
  assert.equal(isSecretField(src('INPUT', { type: 'password' })), true);
});

test('IK2', () => {
  assert.equal(isSecretField(src('INPUT', { autocomplete: 'one-time-code' })), true);
});

test('IK3', () => {
  assert.equal(isSecretField(src('INPUT', { autocomplete: 'cc-number' })), true);
});

test('IK4', () => {
  assert.equal(isSecretField(src('INPUT', { name: 'otp' })), true);
});

test('IK5', () => {
  assert.equal(isSecretField(EMAIL_SRC), false);
});

test('IK6', () => {
  assert.equal(isSecretField(src('INPUT', { name: 'passId' })), true);
});

test('IK7', () => {
  assert.equal(fieldKindOf(src('INPUT', { type: 'email' })), 'email');
});

test('IK8', () => {
  assert.equal(fieldKindOf(src('INPUT', { autocomplete: 'email' })), 'email');
});

test('IK9', () => {
  assert.equal(fieldKindOf(src('INPUT', { inputmode: 'decimal', 'data-btm-kind': 'number-like' })), 'number-like');
});

test('IK10', () => {
  assert.equal(fieldKindOf(src('INPUT', { autocomplete: 'name' })), 'text');
});

test('IK11', () => {
  const E = readE();
  assert.deepEqual(IK11(), E.steps[3]);
});

test('IK12', () => {
  const text = JSON.stringify(IK11());
  for (const word of ['Tanvi', 'tanvi', 'Rathod', 'rathod', 'Outlook', 'outlook']) {
    assert.equal(text.includes(word), false);
  }
});

test('IK13', () => {
  assert.deepEqual(
    inputStepOf(src('INPUT', { type: 'password', 'aria-label': 'Password' }), 'hunter2', { pasted: 0, edits: 7 }, 100),
    {
      kind: 'input',
      t: 100,
      target: { role: 'textbox', label: 'Password', name: null, testId: null },
      fp: null,
      secret: 'filled',
      pasted: 0,
      edits: 7,
    },
  );
});

test('IK14', () => {
  const step = inputStepOf(src('INPUT', { type: 'password', 'aria-label': 'Password' }), '', { pasted: 0, edits: 7 }, 100);
  assert.equal(step.secret, 'empty');
  assert.equal(step.fp, null);
});

test('IK15', () => {
  assert.deepEqual(Object.keys(IK11()), ['kind', 't', 'target', 'fp', 'secret', 'pasted', 'edits']);
});
