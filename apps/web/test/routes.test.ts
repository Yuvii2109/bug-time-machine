/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WEB_ROUTES, WEB_ROUTE_PATHS, matchWebRoute } from '../src/routes.ts';

test('WR1', () => {
  assert.deepEqual(WEB_ROUTE_PATHS, [
    '/',
    '/signup',
    '/signin',
    '/home',
    '/dues',
    '/guests/new',
    '/guests/:id/pass',
    '/ticket/:id',
    '/playground',
  ]);
});

test('WR2', () => {
  const match = matchWebRoute('/');
  assert.equal(match?.route.screen, 'Landing');
  assert.deepEqual(match.params, {});
});

test('WR3', () => {
  const match = matchWebRoute('/ticket/4bf92f3577b34da6a3ce929d0e0e4736');
  assert.equal(match?.route.screen, 'TicketPage');
  assert.deepEqual(match.params, { id: '4bf92f3577b34da6a3ce929d0e0e4736' });
});

test('WR4', () => {
  const match = matchWebRoute('/guests/p_0123456789abcdef/pass');
  assert.equal(match?.route.screen, 'GuestPass');
  assert.deepEqual(match.params, { id: 'p_0123456789abcdef' });
});

test('WR5', () => {
  const match = matchWebRoute('/guests/new');
  assert.equal(match?.route.screen, 'PreapproveGuest');
  assert.deepEqual(match.params, {});
});

test('WR6', () => {
  assert.equal(matchWebRoute('/nope'), null);
});

test('WR7', () => {
  assert.equal(matchWebRoute('/ticket/'), null);
});

test('WR8', () => {
  assert.equal(matchWebRoute('/signin/'), null);
});

test('WR9', () => {
  assert.deepEqual(
    WEB_ROUTES.map((r) => r.screen),
    ['Landing', 'SignUp', 'SignIn', 'Home', 'PayDues', 'PreapproveGuest', 'GuestPass', 'TicketPage', 'Playground'],
  );
});
