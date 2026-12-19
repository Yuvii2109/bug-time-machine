import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Capsule } from '@btm/shared';
import { answerReplay } from '../src/browser/replay-server.ts';
import type { ReplayTarget } from '../src/browser/replay-server.ts';

function readS(): Capsule {
  return JSON.parse(
    readFileSync(fileURLToPath(new URL('../../../fixtures/capsules/hero.sample.json', import.meta.url)), 'utf8'),
  ) as Capsule;
}

async function withReplayAllowed<T>(fn: (target: ReplayTarget) => Promise<T>): Promise<T> {
  const prev = process.env.BTM_REPLAY_ALLOWED;
  process.env.BTM_REPLAY_ALLOWED = 'true';
  try {
    const mod = (await import('@btm/darwaza-btm')) as unknown as ReplayTarget;
    return await fn({ app: mod.app, btmOptions: mod.btmOptions });
  } finally {
    if (prev === undefined) delete process.env.BTM_REPLAY_ALLOWED;
    else process.env.BTM_REPLAY_ALLOWED = prev;
  }
}

test('RS1', async () => {
  await withReplayAllowed(async (target) => {
    const out = await answerReplay(
      readS(),
      { method: 'POST', path: '/api/app/signin', headers: {}, body: '{"email":"Ashok.Bhadra@Example.com"}' },
      target,
    );
    assert.equal(out.status, 404);
    assert.equal(out.body, '{"code":"NO_SUCH_ID","message":"No account with this email"}');
  });
});

test('RS2', async () => {
  await withReplayAllowed(async (target) => {
    const out = await answerReplay(
      readS(),
      { method: 'POST', path: '/api/app/signin', headers: {}, body: '{"email":"ashok.bhadra@example.com"}' },
      target,
    );
    assert.equal(out.status, 200);
  });
});

test('RS3', async () => {
  await withReplayAllowed(async (target) => {
    const out = await answerReplay(
      readS(),
      { method: 'GET', path: '/api/btm/tickets/4bf92f3577b34da6a3ce929d0e0e4736', headers: {}, body: '' },
      target,
    );
    assert.equal(out.status, 404);
    assert.equal(out.body, '{"code":"NOT_FOUND","message":"No such route"}');
  });
});
