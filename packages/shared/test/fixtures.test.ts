import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { Capsule, CauseReport, Episode, Ticket } from '../src/types.ts';

const SAMPLES = {
  capsule: 'capsules/hero.sample.json',
  episode: 'episodes/hero.sample.json',
  report: 'reports/hero.sample.json',
  ticket: 'tickets/hero.sample.json',
} as const;

function sampleText(name: keyof typeof SAMPLES): string {
  return readFileSync(new URL(`../../../fixtures/${SAMPLES[name]}`, import.meta.url), 'utf8');
}

function compactBytes(value: unknown): number {
  return new TextEncoder().encode(JSON.stringify(value)).length;
}

test('FX1 compact capsule sample is 2874 bytes', () => {
  const capsule = JSON.parse(sampleText('capsule')) as Capsule;
  assert.equal(compactBytes(capsule), 2874);
});

test('FX2 compact episode sample is 1380 bytes', () => {
  const episode = JSON.parse(sampleText('episode')) as Episode;
  assert.equal(compactBytes(episode), 1380);
});

test('FX3 compact cause report sample is 8153 bytes', () => {
  const report = JSON.parse(sampleText('report')) as CauseReport;
  assert.equal(compactBytes(report), 8153);
});

test('FX4 compact ticket sample is 12523 bytes', () => {
  const ticket = JSON.parse(sampleText('ticket')) as Ticket;
  assert.equal(compactBytes(ticket), 12523);
});

test('FX5 ticket sample keys and values', () => {
  const ticket = JSON.parse(sampleText('ticket')) as Ticket;
  const capsule = JSON.parse(sampleText('capsule')) as Capsule;
  const episode = JSON.parse(sampleText('episode')) as Episode;
  const report = JSON.parse(sampleText('report')) as CauseReport;
  assert.deepEqual(Object.keys(ticket), ['v', 'id', 'capsule', 'otherCapsules', 'episode', 'analysis', 'reported']);
  assert.equal(ticket.v, 1);
  assert.equal(ticket.id, '4bf92f3577b34da6a3ce929d0e0e4736');
  assert.deepEqual(ticket.capsule, capsule);
  assert.equal(ticket.otherCapsules, 0);
  assert.deepEqual(ticket.episode, episode);
  assert.deepEqual(ticket.analysis, report);
  assert.equal(ticket.reported, false);
});

test('FX6 no sample holds the fictional persona text', () => {
  for (const name of Object.keys(SAMPLES) as Array<keyof typeof SAMPLES>) {
    const text = sampleText(name);
    for (const needle of ['Tanvi', 'tanvi', 'Rathod', 'rathod', 'Outlook', 'outlook']) {
      assert.equal(text.includes(needle), false, `${SAMPLES[name]} contains ${needle}`);
    }
  }
});
