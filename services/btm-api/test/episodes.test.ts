import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Capsule, Episode } from '@btm/shared';
import { handler } from '../src/handler.ts';
import { isEpisode, postEpisode } from '../src/routes/episodes.ts';
import { capItem, ev, fakeStore } from './fixtures/events.ts';

const NOW = 1797517900000;

function E(): Episode {
  return JSON.parse(readFileSync(fileURLToPath(new URL('../../../fixtures/episodes/hero.sample.json', import.meta.url)), 'utf8')) as Episode;
}
function S(): Capsule {
  return JSON.parse(readFileSync(fileURLToPath(new URL('../../../fixtures/capsules/hero.sample.json', import.meta.url)), 'utf8')) as Capsule;
}
/** E as a plain record, for rows that break its shape on purpose. */
function loose(): Record<string, unknown> & { steps: Record<string, unknown>[]; env: { viewport: Record<string, unknown> } } {
  return E() as unknown as Record<string, unknown> & { steps: Record<string, unknown>[]; env: { viewport: Record<string, unknown> } };
}

test('EP1 the 8.2 sample is an episode', () => {
  assert.equal(isEpisode(E()), true);
});

test('EP2 v 2 is not', () => {
  assert.equal(isEpisode({ ...E(), v: 2 }), false);
});

test('EP3 a bad tabId is not', () => {
  assert.equal(isEpisode({ ...E(), tabId: 'XYZ' }), false);
});

test('EP4 an all-zero traceId is not', () => {
  assert.equal(isEpisode({ ...E(), traceId: '00000000000000000000000000000000' }), false);
});

test('EP5 a flag trigger is not', () => {
  assert.equal(isEpisode({ ...E(), trigger: { kind: 'flag', t: 1, code: 'X' } }), false);
});

test('EP6 51 steps is not', () => {
  const e = E();
  const first = e.steps[0];
  assert.ok(first);
  assert.equal(isEpisode({ ...e, steps: Array.from({ length: 51 }, () => first) }), false);
});

test('EP7 an extra key on an input step is not', () => {
  const e = loose();
  e.steps[3] = { ...e.steps[3], value: 'x' };
  assert.equal(isEpisode(e), false);
});

test('EP8 a string viewport width is not', () => {
  const e = loose();
  e.env.viewport.w = '1280';
  assert.equal(isEpisode(e), false);
});

test('EP9 an extra top-level key is not', () => {
  assert.equal(isEpisode({ ...E(), ua: 'x' }), false);
});

test('EP10 a report trigger with no steps is', () => {
  assert.equal(isEpisode({ ...E(), trigger: { kind: 'report', t: 7000 }, steps: [] }), true);
});

test('EP11 a number label is not', () => {
  const e = loose();
  const step = e.steps[1] as { target: Record<string, unknown> };
  step.target.label = 42;
  assert.equal(isEpisode(e), false);
});

test('EP12 an empty app is not', () => {
  assert.equal(isEpisode({ ...E(), app: '' }), false);
});

test('EP13 an extra key in a fingerprint is not', () => {
  const e = loose();
  const step = e.steps[3] as { fp: Record<string, unknown> };
  step.fp = { ...step.fp, raw: 'x' };
  assert.equal(isEpisode(e), false);
});

test('RT1 a valid episode is stored and answered 201', async () => {
  const store = fakeStore({ queryTrace: [capItem(S())] });
  const res = await postEpisode(ev('POST /api/btm/episodes', JSON.stringify(E())), NOW, store);
  assert.equal(res.statusCode, 201);
  assert.equal(res.body, '{"ok":true,"ticket":"4bf92f3577b34da6a3ce929d0e0e4736"}');
  assert.deepEqual(store.calls.putEpisode, [['4bf92f3577b34da6a3ce929d0e0e4736', E(), 1798122600, 1797517900000]]);
});

test('RT2 a body of 8,193 bytes is TOO_LARGE', async () => {
  await assert.rejects(postEpisode(ev('POST /api/btm/episodes', 'a'.repeat(8193)), NOW, fakeStore()), {
    name: 'AppError',
    code: 'TOO_LARGE',
    status: 413,
  });
});

test('RT3 a body that does not parse is BAD_JSON', async () => {
  await assert.rejects(postEpisode(ev('POST /api/btm/episodes', '{bad'), NOW, fakeStore()), { name: 'AppError', code: 'BAD_JSON', status: 400 });
});

test('RT4 a trigger ref that is not the traceId is BAD_EPISODE', async () => {
  const e = E();
  const body = { ...e, trigger: { ...e.trigger, ref: 'ffffffffffffffffffffffffffffffff' } };
  await assert.rejects(postEpisode(ev('POST /api/btm/episodes', JSON.stringify(body)), NOW, fakeStore({ queryTrace: [capItem(S())] })), {
    name: 'AppError',
    code: 'BAD_EPISODE',
    status: 400,
  });
});

test('RT5 no ticket is NO_SUCH_TICKET, with no slot taken', async () => {
  const store = fakeStore({ queryTrace: [] });
  await assert.rejects(postEpisode(ev('POST /api/btm/episodes', JSON.stringify(E())), NOW, store), {
    name: 'AppError',
    code: 'NO_SUCH_TICKET',
    status: 404,
  });
  assert.deepEqual(store.calls.takeSlot, []);
});

test('RT6 no slot is DEMO_QUOTA, with nothing stored', async () => {
  const store = fakeStore({ queryTrace: [capItem(S())], takeSlot: false });
  await assert.rejects(postEpisode(ev('POST /api/btm/episodes', JSON.stringify(E())), NOW, store), {
    name: 'AppError',
    code: 'DEMO_QUOTA',
    status: 429,
  });
  assert.deepEqual(store.calls.putEpisode, []);
});

test('RT13 the handler answers an 8,193-byte episode with 413 TOO_LARGE', async () => {
  const res = await handler(ev('POST /api/btm/episodes', 'a'.repeat(8193)), { awsRequestId: 'r', functionName: 'f' });
  assert.equal(res.statusCode, 413);
  assert.equal(res.body, '{"code":"TOO_LARGE","message":"The request body is too large"}');
});
