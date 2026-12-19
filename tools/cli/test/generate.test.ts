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

test('a line break in a later nav route stays inside the comment', () => {
  const E = readE();
  assert.deepEqual(
    lineForStep({ kind: 'nav', t: 1, route: '/a\nb\rc\u2028d\u2029e' }, 2, E, {}),
    ['  // opened /a b c d e'],
  );
});

test('no episode string can end a comment line and become spec code', () => {
  const E = readE();
  const evil = "x\n  await import('node:child_process');//";
  const steps: Parameters<typeof lineForStep>[0][] = [
    { kind: 'nav', t: 1, route: `/${evil}` },
    { kind: 'click', t: 1, target: { role: 'generic', label: evil, name: null, testId: null } },
    { kind: 'input', t: 1, target: { role: 'textbox', label: evil, name: 'password', testId: null }, fp: null, secret: 'filled', pasted: 0, edits: 1 },
    { kind: 'input', t: 1, target: { role: 'textbox', label: evil, name: 'missing', testId: null }, fp: null, secret: null, pasted: 0, edits: 1 },
    { kind: 'input', t: 1, target: { role: 'textbox', label: evil, name: 'email', testId: null }, fp: null, secret: null, pasted: 0, edits: 1 },
    { kind: 'request', t: 1, method: 'POST', route: `/${evil}`, status: 404, ms: 1, spanId: '00f067aa0ba902b7', ref: '4bf92f3577b34da6a3ce929d0e0e4736' },
  ];
  for (const step of steps) {
    const lines = lineForStep(step, 2, E, { email: 'a@example.com' });
    assert.equal(lines.length, 1);
    assert.equal(/[\r\n\u2028\u2029]/.test(lines[0] ?? ''), false);
    assert.equal(lines[0]?.startsWith('  //'), true);
  }
});

test('a field named after an Object.prototype member has no stand-in', () => {
  const E = readE();
  const s = E.steps[3];
  assert.ok(s !== undefined && s.kind === 'input');
  assert.deepEqual(
    lineForStep({ ...s, target: { ...s.target, name: 'constructor' } }, 3, E, standInValues(readS())),
    ['  // no stand-in for "Email"'],
  );
});
