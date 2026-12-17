import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { ClickStep, Episode } from '@btm/shared';
import { buildEpisode, findTrigger, trimEpisode } from '../src/episode.ts';

function loadHeroEpisode(): Episode {
  return JSON.parse(
    readFileSync(fileURLToPath(new URL('../../../fixtures/episodes/hero.sample.json', import.meta.url)), 'utf8'),
  ) as Episode;
}

function C(i: number): ClickStep {
  return {
    kind: 'click',
    t: i,
    target: { role: 'button', label: `Step ${String(i)}`, name: null, testId: null },
  };
}

test('BR7', () => {
  const E = loadHeroEpisode();
  const trimmed = trimEpisode(E, 8192);
  assert.deepEqual(trimmed, E);
  assert.equal(new TextEncoder().encode(JSON.stringify(trimmed)).byteLength, 1380);
});

test('BR8', () => {
  const E = loadHeroEpisode();
  const big: Episode = { ...E, steps: Array.from({ length: 50 }, (_, i) => C(i)) };
  const trimmed = trimEpisode(big, 1500);
  assert.equal(trimmed.steps.length, 11);
  assert.equal(trimmed.steps[0]?.t, 39);
  assert.equal(trimmed.steps[10]?.t, 49);
  assert.equal(new TextEncoder().encode(JSON.stringify(trimmed)).byteLength, 1410);
});

test('EV1', () => {
  const E = loadHeroEpisode();
  const big: Episode = { ...E, steps: Array.from({ length: 50 }, (_, i) => C(i)) };
  trimEpisode(big, 1500);
  assert.equal(big.steps.length, 50);
});

test('EV2', () => {
  const E = loadHeroEpisode();
  const trimmed = trimEpisode(E, 200);
  assert.deepEqual(trimmed.steps, []);
  const { steps: _ignored, ...restExpected } = E;
  const { steps: _ignored2, ...restActual } = trimmed;
  assert.deepEqual(restActual, restExpected);
});

test('EV3', () => {
  const E = loadHeroEpisode();
  const built = buildEpisode({
    app: E.app,
    release: E.release,
    tabId: E.tabId,
    traceId: E.traceId,
    trigger: E.trigger,
    steps: E.steps,
    env: E.env,
  });
  assert.equal(JSON.stringify(built), JSON.stringify(E));
});

test('EV4', () => {
  const E = loadHeroEpisode();
  assert.deepEqual(findTrigger(E.steps, '4bf92f3577b34da6a3ce929d0e0e4736'), E.steps[5]);
});

test('EV5', () => {
  const E = loadHeroEpisode();
  assert.equal(findTrigger(E.steps, 'ffffffffffffffffffffffffffffffff'), null);
});

test('EV6', () => {
  const E = loadHeroEpisode();
  const reqStep = E.steps[5];
  assert.ok(reqStep?.kind === 'request');
  const found = findTrigger([{ ...reqStep, t: 100 }, { ...reqStep, t: 200 }], '4bf92f3577b34da6a3ce929d0e0e4736');
  assert.equal(found?.t, 200);
});
