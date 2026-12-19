import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { ClickStep, Episode, ReportStep, RequestStep } from '@btm/shared';
import { buildEpisode, findTrigger, trimEpisode } from '../src/episode.ts';

function readE(): Episode {
  return JSON.parse(readFileSync(fileURLToPath(new URL('../../../fixtures/episodes/hero.sample.json', import.meta.url)), 'utf8')) as Episode;
}

function C(i: number): ClickStep {
  return { kind: 'click', t: i, target: { role: 'button', label: 'Step ' + i, name: null, testId: null } };
}

function bytes(value: unknown): number {
  return new TextEncoder().encode(JSON.stringify(value)).length;
}

function fiftyClicks(E: Episode): Episode {
  return { ...E, steps: Array.from({ length: 50 }, (_, i) => C(i)) };
}

/** E.steps[5], the hero request step. */
function heroRequest(E: Episode): RequestStep {
  return E.steps[5] as RequestStep;
}

test('BR7', () => {
  const E = readE();
  const out = trimEpisode(E, 8192);
  assert.deepEqual(out, E);
  assert.equal(bytes(out), 1380);
});

test('BR8', () => {
  const out = trimEpisode(fiftyClicks(readE()), 1500);
  assert.equal(out.steps.length, 11);
  assert.equal(out.steps[0]?.t, 39);
  assert.equal(out.steps[10]?.t, 49);
  assert.equal(bytes(out), 1410);
  assert.equal(bytes({ ...out, steps: [C(38), ...out.steps] }), 1505);
});

test('EV1', () => {
  const input = fiftyClicks(readE());
  trimEpisode(input, 1500);
  assert.equal(input.steps.length, 50);
});

test('EV2', () => {
  const E = readE();
  const out = trimEpisode(E, 200);
  assert.deepEqual(out.steps, []);
  assert.deepEqual({ ...out, steps: E.steps }, E);
});

test('EV3', () => {
  const E = readE();
  const built = buildEpisode({ app: E.app, release: E.release, tabId: E.tabId, traceId: E.traceId, trigger: E.trigger, steps: E.steps, env: E.env });
  assert.equal(JSON.stringify(built), JSON.stringify(E));
});

test('EV4', () => {
  const E = readE();
  assert.deepEqual(findTrigger(E.steps, '4bf92f3577b34da6a3ce929d0e0e4736'), E.steps[5]);
});

test('EV5', () => assert.equal(findTrigger(readE().steps, 'ffffffffffffffffffffffffffffffff'), null));

test('EV6', () => {
  const step = heroRequest(readE());
  const found = findTrigger([{ ...step, t: 100 }, { ...step, t: 200 }], '4bf92f3577b34da6a3ce929d0e0e4736');
  assert.deepEqual(found, { ...step, t: 200 });
});

const HERO = '4bf92f3577b34da6a3ce929d0e0e4736';
const RS: ReportStep = { kind: 'report', t: 7000 };

test('RE4', () => {
  const E = readE();
  assert.deepEqual(findTrigger([...E.steps.slice(0, 5), RS], HERO), RS);
});

test('RE5', () => {
  const E = readE();
  assert.deepEqual(findTrigger([...E.steps, RS], HERO), E.steps[5]);
});

test('RE6', () => {
  const E = readE();
  assert.equal(findTrigger(E.steps.slice(0, 5), HERO), null);
});
