import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { CauseReport, Capsule, Episode, Item, Ticket } from '@btm/shared';
import { handler } from '../src/handler.ts';
import { deleteTicket, getTicket } from '../src/routes/tickets.ts';
import { analysisItem, capItem, episodeItem, ev, fakeStore } from './fixtures/events.ts';

const NOW = 1797517900000;
const ref = '4bf92f3577b34da6a3ce929d0e0e4736';

function sample(folder: 'capsules' | 'episodes' | 'reports' | 'tickets'): unknown {
  return JSON.parse(readFileSync(fileURLToPath(new URL(`../../../fixtures/${folder}/hero.sample.json`, import.meta.url)), 'utf8'));
}
function ITEMS2(): Item[] {
  return [
    capItem(sample('capsules') as Capsule),
    episodeItem(ref, sample('episodes') as Episode, 1798122600),
    analysisItem(ref, '00f067aa0ba902b7', sample('reports') as CauseReport, 1798122600),
  ];
}

test('RT7 a ticket is answered 200 with the 8.4 ticket', async () => {
  const res = await getTicket(ev('GET /api/btm/tickets/{id}', undefined, ref), NOW, fakeStore({ queryTrace: ITEMS2() }));
  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.headers, { 'content-type': 'application/json; charset=utf-8' });
  assert.deepEqual(JSON.parse(res.body), sample('tickets') as Ticket);
});

test('RT8 a bad id is BAD_ID, with no query', async () => {
  const store = fakeStore({ queryTrace: ITEMS2() });
  await assert.rejects(getTicket(ev('GET /api/btm/tickets/{id}', undefined, 'XYZ'), NOW, store), { name: 'AppError', code: 'BAD_ID', status: 400 });
  assert.deepEqual(store.calls.queryTrace, []);
});

test('RT9 no items is NO_SUCH_TICKET', async () => {
  await assert.rejects(getTicket(ev('GET /api/btm/tickets/{id}', undefined, ref), NOW, fakeStore({ queryTrace: [] })), {
    name: 'AppError',
    code: 'NO_SUCH_TICKET',
    status: 404,
  });
});

test('RT10 delete answers the deleted count', async () => {
  const res = await deleteTicket(ev('DELETE /api/btm/tickets/{id}', undefined, ref), NOW, fakeStore({ deleteTrace: 4 }));
  assert.equal(res.statusCode, 200);
  assert.equal(res.body, '{"deleted":4}');
});

test('RT11 an uppercase id is BAD_ID', async () => {
  await assert.rejects(deleteTicket(ev('DELETE /api/btm/tickets/{id}', undefined, '4BF92F3577B34DA6A3CE929D0E0E4736'), NOW, fakeStore()), {
    name: 'AppError',
    code: 'BAD_ID',
    status: 400,
  });
});

test('RT12 an unknown route is 404 NOT_FOUND', async () => {
  const res = await handler(ev('GET /api/btm/nothing'), { awsRequestId: 'r', functionName: 'f' });
  assert.equal(res.statusCode, 404);
  assert.equal(res.body, '{"code":"NOT_FOUND","message":"No such route"}');
});
