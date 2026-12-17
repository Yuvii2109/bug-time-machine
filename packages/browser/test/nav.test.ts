import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Episode } from '@btm/shared';
import { matchNavRoute, navStepOf } from '../src/nav.ts';

const ROUTES = [
  '/',
  '/signup',
  '/signin',
  '/home',
  '/dues',
  '/guests/new',
  '/guests/:id/pass',
  '/ticket/:id',
  '/playground',
] as const;

function loadHeroEpisode(): Episode {
  return JSON.parse(
    readFileSync(fileURLToPath(new URL('../../../fixtures/episodes/hero.sample.json', import.meta.url)), 'utf8'),
  ) as Episode;
}

test('BR5', () => {
  assert.equal(matchNavRoute('/ticket/4bf92f3577b34da6a3ce929d0e0e4736', ROUTES), '/ticket/:id');
});

test('BR6', () => {
  assert.equal(matchNavRoute('/nope', ROUTES), '(unmatched)');
});

test('NV1', () => {
  const E = loadHeroEpisode();
  assert.deepEqual(navStepOf('', ROUTES, 310), E.steps[0]);
});

test('NV2', () => {
  const E = loadHeroEpisode();
  assert.deepEqual(navStepOf('#/signin', ROUTES, 2150), E.steps[2]);
});

test('NV3', () => {
  assert.deepEqual(navStepOf('#', ROUTES, 5), { kind: 'nav', t: 5, route: '/' });
});

test('NV4', () => {
  assert.equal(matchNavRoute('/ticket/', ROUTES), '(unmatched)');
});

test('NV5', () => {
  assert.equal(matchNavRoute('/guests/p_0123456789abcdef/pass', ROUTES), '/guests/:id/pass');
});
