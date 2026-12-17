import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Episode } from '@btm/shared';
import { targetOf } from '../src/targets.ts';
import type { TargetSource } from '../src/targets.ts';
import { CLICK_SELECTOR, clickStepOf } from '../src/clicks.ts';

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

test('TG1', () => {
  assert.deepEqual(targetOf(EMAIL_SRC), { role: 'textbox', label: 'Email', name: 'email', testId: 'signin-email' });
});

test('TG2', () => {
  assert.deepEqual(targetOf(src('BUTTON', { 'aria-label': 'Sign in', 'data-testid': 'signin-submit' })), {
    role: 'button',
    label: 'Sign in',
    name: null,
    testId: 'signin-submit',
  });
});

test('TG3', () => {
  assert.deepEqual(
    targetOf(src('A', { href: '#/signin', 'aria-label': 'Sign in', 'data-testid': 'landing-signin' })),
    { role: 'link', label: 'Sign in', name: null, testId: 'landing-signin' },
  );
});

test('TG4', () => {
  assert.deepEqual(targetOf(src('INPUT', { type: 'submit' })), {
    role: 'button',
    label: '(unlabelled)',
    name: null,
    testId: null,
  });
});

test('TG5', () => {
  assert.deepEqual(targetOf(src('INPUT', { type: 'checkbox', 'aria-label': 'Remember me' })), {
    role: 'checkbox',
    label: 'Remember me',
    name: null,
    testId: null,
  });
});

test('TG6', () => {
  assert.deepEqual(
    targetOf(src('SELECT', { name: 'head', 'aria-label': 'What for', 'data-testid': 'dues-head' })),
    { role: 'combobox', label: 'What for', name: 'head', testId: 'dues-head' },
  );
});

test('TG7', () => {
  assert.deepEqual(targetOf(src('DIV', { role: 'button', 'aria-label': 'Close' })), {
    role: 'button',
    label: 'Close',
    name: null,
    testId: null,
  });
});

test('TG8', () => {
  assert.deepEqual(targetOf(src('BUTTON', { 'data-btm-label': '', 'aria-label': '' })), {
    role: 'button',
    label: '(unlabelled)',
    name: null,
    testId: null,
  });
});

test('TG9', () => {
  assert.deepEqual(targetOf(src('TEXTAREA', {})), {
    role: 'textbox',
    label: '(unlabelled)',
    name: null,
    testId: null,
  });
});

test('TG10', () => {
  assert.deepEqual(targetOf(src('SPAN', {})), {
    role: 'generic',
    label: '(unlabelled)',
    name: null,
    testId: null,
  });
});

test('TG11', () => {
  assert.equal(targetOf(src('BUTTON', { 'data-btm-label': 'Pay', 'aria-label': 'Pay now' })).label, 'Pay now');
});

test('TG12', () => {
  const E = readE();
  assert.deepEqual(clickStepOf(src('BUTTON', { 'aria-label': 'Sign in', 'data-testid': 'signin-submit' }), 6480), E.steps[4]);
});

test('TG13', () => {
  assert.equal(CLICK_SELECTOR, 'button, a, [role=button], input[type=submit], input[type=checkbox]');
});
