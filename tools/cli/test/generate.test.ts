import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Capsule, Episode } from '@btm/shared';
import { lineForStep, specLines, standInValues } from '../src/browser/generate.ts';

function readE(): Episode {
  return JSON.parse(
    readFileSync(fileURLToPath(new URL('../../../fixtures/episodes/hero.sample.json', import.meta.url)), 'utf8'),
  ) as Episode;
}

function readS(): Capsule {
  return JSON.parse(
    readFileSync(fileURLToPath(new URL('../../../fixtures/capsules/hero.sample.json', import.meta.url)), 'utf8'),
  ) as Capsule;
}

test('GN1', () => {
  assert.deepEqual(standInValues(readS()), { email: 'Ashok.Bhadra@Example.com' });
});

test('GN2', () => {
  const S = readS();
  assert.deepEqual(standInValues({ ...S, request: { ...S.request, body: null } }), {});
});

test('GN3', () => {
  const E = readE();
  const s = E.steps[0];
  assert.ok(s !== undefined);
  assert.deepEqual(lineForStep(s, 0, E, {}), ['  await page.goto("http://localhost:5173/#/");']);
});

test('GN4', () => {
  const E = readE();
  const s = E.steps[2];
  assert.ok(s !== undefined);
  assert.deepEqual(lineForStep(s, 2, E, {}), ['  // opened /signin']);
});

test('GN5', () => {
  const E = readE();
  const s = E.steps[1];
  assert.ok(s !== undefined);
  assert.deepEqual(lineForStep(s, 1, E, {}), [
    '  await page.getByRole("link", { name: "Sign in", exact: true }).click();',
  ]);
});

test('GN6', () => {
  const E = readE();
  const s = E.steps[3];
  assert.ok(s !== undefined);
  assert.deepEqual(lineForStep(s, 3, E, standInValues(readS())), [
    '  await page.getByLabel("Email", { exact: true }).fill("Ashok.Bhadra@Example.com");',
  ]);
});

test('GN7', () => {
  const E = readE();
  const s = E.steps[4];
  assert.ok(s !== undefined);
  assert.deepEqual(lineForStep(s, 4, E, {}), [
    '  const responsePromise = page.waitForResponse((r) => new URL(r.url()).pathname === "/api/app/signin" && r.request().method() === "POST");',
    '  await page.getByRole("button", { name: "Sign in", exact: true }).click();',
    '  const response = await responsePromise;',
  ]);
});

test('GN8', () => {
  const E = readE();
  const s = E.steps[6];
  assert.ok(s !== undefined);
  assert.deepEqual(lineForStep(s, 6, E, {}), ['  // App flagged NO_SUCH_ID']);
});

test('GN9', () => {
  const E = readE();
  assert.deepEqual(
    lineForStep(
      {
        kind: 'input',
        t: 1,
        target: { role: 'textbox', label: 'Password', name: 'password', testId: null },
        fp: null,
        secret: 'filled',
        pasted: 0,
        edits: 1,
      },
      0,
      E,
      {},
    ),
    ['  // skipped a secret field (Password)'],
  );
});

test('GN11', () => {
  const E = readE();
  const s = E.steps[3];
  assert.ok(s !== undefined);
  assert.deepEqual(lineForStep(s, 3, E, { email: 'a@example.com' }), [
    '  // stand-in for "Email" does not match the typed shape',
  ]);
});

test('GN10', () => {
  const lines = specLines(readE(), readS());
  assert.equal(lines.length, 15);
  assert.equal(lines.at(-1), '});');
});

test('GN12', () => {
  const E = readE();
  const s = E.steps[4];
  assert.ok(s !== undefined);
  assert.deepEqual(lineForStep(s, 4, { ...E, trigger: { ...E.trigger } }, {}), [
    '  const responsePromise = page.waitForResponse((r) => new URL(r.url()).pathname === "/api/app/signin" && r.request().method() === "POST");',
    '  await page.getByRole("button", { name: "Sign in", exact: true }).click();',
    '  const response = await responsePromise;',
  ]);
});

test('GN13', () => {
  const E = readE();
  const s = E.steps[4];
  assert.ok(s !== undefined);
  assert.equal(E.trigger.kind, 'request');
  assert.deepEqual(
    lineForStep(s, 4, { ...E, trigger: { ...E.trigger, spanId: '0000000000000001' } }, {}),
    ['  await page.getByRole("button", { name: "Sign in", exact: true }).click();'],
  );
});
