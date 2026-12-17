import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ticketFromItems } from '../src/ticket.ts';
import type { CauseReport, Capsule, Episode, Item, Ticket } from '../src/types.ts';
import { analysisItem, capItem, episodeItem, reportItem } from './fixtures/items.ts';

const ref = '4bf92f3577b34da6a3ce929d0e0e4736';
const NOW = 1797517900;

function sample(folder: 'capsules' | 'episodes' | 'reports' | 'tickets'): unknown {
  return JSON.parse(readFileSync(fileURLToPath(new URL(`../../../fixtures/${folder}/hero.sample.json`, import.meta.url)), 'utf8'));
}
function S(): Capsule {
  return sample('capsules') as Capsule;
}
function E(): Episode {
  return sample('episodes') as Episode;
}
function R(): CauseReport {
  return sample('reports') as CauseReport;
}
function T(): Ticket {
  return sample('tickets') as Ticket;
}
function CAP(x: Partial<Capsule> = {}): Item {
  return capItem({ ...S(), ...x });
}
function TK1_EXPECTED(): Ticket {
  return { v: 1, id: ref, capsule: S(), otherCapsules: 0, episode: null, analysis: null, reported: false };
}

test('TK1 one capsule', () => {
  assert.deepEqual(ticketFromItems([CAP()], NOW), TK1_EXPECTED());
});

test('TK2 capsule, episode and analysis deep-equal the 8.4 ticket', () => {
  const items = [CAP(), episodeItem(ref, E(), 1798122600), analysisItem(ref, '00f067aa0ba902b7', R(), 1798122600)];
  assert.deepEqual(ticketFromItems(items, NOW), T());
});

test('TK3 now equal to expiresAt gives null', () => {
  assert.equal(ticketFromItems([CAP()], 1798122600), null);
});

test('TK4 a pending capsule before hiddenAfter is a ticket', () => {
  const ticket = ticketFromItems([CAP({ status: 'pending', hiddenAfter: 1797518700 })], 1797518699);
  assert.notEqual(ticket, null);
});

test('TK5 a pending capsule at hiddenAfter gives null', () => {
  assert.equal(ticketFromItems([CAP({ status: 'pending', hiddenAfter: 1797518700 })], 1797518700), null);
});

test('TK6 a counting report keeps a hidden pending capsule visible', () => {
  const ticket = ticketFromItems([CAP({ status: 'pending', hiddenAfter: 1797518700 }), reportItem(ref, 1798122600)], 1797518800);
  assert.notEqual(ticket, null);
  assert.equal(ticket?.reported, true);
});

test('TK7 the newest capsule wins and the other is counted', () => {
  const ticket = ticketFromItems([CAP(), CAP({ createdAt: '2026-12-17T14:30:05.000Z', spanId: '1111111111111111' })], NOW);
  assert.equal(ticket?.capsule.spanId, '1111111111111111');
  assert.equal(ticket?.capsule.createdAt, '2026-12-17T14:30:05.000Z');
  assert.equal(ticket?.otherCapsules, 1);
});

test('TK8 an analysis of another span is ignored', () => {
  assert.equal(ticketFromItems([CAP(), analysisItem(ref, '1111111111111111', R(), 1798122600)], NOW)?.analysis, null);
});

test('TK9 a capsule whose json does not parse is absent', () => {
  assert.equal(ticketFromItems([{ ...CAP(), json: '{bad' }], NOW), null);
});

test('TK10 no items gives null', () => {
  assert.equal(ticketFromItems([], NOW), null);
});

test('TK11 an expired episode is null', () => {
  assert.equal(ticketFromItems([CAP(), episodeItem(ref, E(), 1797517900)], NOW)?.episode, null);
});

test('TK12 an expired report does not count', () => {
  assert.equal(ticketFromItems([CAP(), reportItem(ref, 1797517800)], NOW)?.reported, false);
});

test('TK13 a PIN item is ignored', () => {
  const pin: Item = { pk: 'TRACE#4bf92f3577b34da6a3ce929d0e0e4736', sk: 'PIN', type: 'PIN', bug: 1, expiresAt: 1814313600 };
  assert.deepEqual(ticketFromItems([CAP(), pin], NOW), TK1_EXPECTED());
});

test('TK14 a non-number expiresAt makes the capsule absent', () => {
  assert.equal(ticketFromItems([{ ...CAP(), expiresAt: '1798122600' }], NOW), null);
});

test('TK15 an expired analysis is null', () => {
  assert.equal(ticketFromItems([CAP(), analysisItem(ref, '00f067aa0ba902b7', R(), 1797517800)], NOW)?.analysis, null);
});

test('TK16 the result keys are in the 8.4 order', () => {
  const items = [CAP(), episodeItem(ref, E(), 1798122600), analysisItem(ref, '00f067aa0ba902b7', R(), 1798122600)];
  const ticket = ticketFromItems(items, NOW);
  assert.deepEqual(Object.keys(ticket ?? {}), ['v', 'id', 'capsule', 'otherCapsules', 'episode', 'analysis', 'reported']);
});
