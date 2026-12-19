import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { eventFromCapsule, replayBlockOf } from '@btm/replay';
import type { Capsule } from '@btm/shared';
import { replay } from '../src/replay.ts';

const HERO = '4bf92f3577b34da6a3ce929d0e0e4736';
const ENV_KEYS = [
  'BTM_REPLAY_ALLOWED',
  'AWS_ENDPOINT_URL_DYNAMODB',
  'AWS_REGION',
  'AWS_ACCESS_KEY_ID',
  'AWS_SECRET_ACCESS_KEY',
] as const;

function loadSampleCapsule(): Capsule {
  return JSON.parse(
    readFileSync(fileURLToPath(new URL('../../../fixtures/capsules/hero.sample.json', import.meta.url)), 'utf8'),
  ) as Capsule;
}

function writeEvent(root: string, capsule: Capsule): void {
  const dir = join(root, 'events');
  mkdirSync(dir, { recursive: true });
  const event = {
    ...eventFromCapsule(capsule),
    __btm: replayBlockOf(capsule),
  };
  writeFileSync(join(dir, `${capsule.traceId}.json`), JSON.stringify(event), 'utf8');
}

function saveEnv(): Record<string, string | undefined> {
  const saved: Record<string, string | undefined> = {};
  for (const key of ENV_KEYS) {
    saved[key] = process.env[key];
  }
  return saved;
}

function restoreEnv(saved: Record<string, string | undefined>): void {
  for (const key of ENV_KEYS) {
    const val = saved[key];
    if (val === undefined) delete process.env[key];
    else process.env[key] = val;
  }
}

test('CL5', async (t) => {
  const saved = saveEnv();
  const tmp = mkdtempSync(join(tmpdir(), 'btm-'));
  try {
    const S = loadSampleCapsule();
    writeEvent(tmp, S);
    const logs: string[] = [];
    t.mock.method(console, 'log', (...args: unknown[]) => {
      logs.push(args.map(String).join(' '));
    });
    const code = await replay(HERO, tmp);
    assert.equal(code, 0);
    assert.deepEqual(logs, [
      'Replaying 4bf92f3577b34da6a3ce929d0e0e4736: POST /api/app/signin at 2026-12-17T14:30:00.000Z (TZ :UTC)',
      'Response: 404 {"code":"NO_SUCH_ID","message":"No account with this email"}',
      'Reproduced: same signature (NO_SUCH_ID @ signIn, apps/darwaza-api/src/auth/signin.ts:14)',
    ]);
  } finally {
    restoreEnv(saved);
    rmSync(tmp, { recursive: true, force: true });
  }
});

test('CL6', async (t) => {
  const saved = saveEnv();
  const emptyTmp = mkdtempSync(join(tmpdir(), 'btm-'));
  try {
    const errs: string[] = [];
    t.mock.method(console, 'error', (...args: unknown[]) => {
      errs.push(args.map(String).join(' '));
    });
    const code = await replay(HERO, emptyTmp);
    assert.equal(code, 2);
    assert.deepEqual(errs, [
      'replay: events/4bf92f3577b34da6a3ce929d0e0e4736.json not found. Run: npm run btm -- pull 4bf92f3577b34da6a3ce929d0e0e4736',
    ]);
  } finally {
    restoreEnv(saved);
    rmSync(emptyTmp, { recursive: true, force: true });
  }
});

test('RP1', async (t) => {
  const saved = saveEnv();
  const tmp = mkdtempSync(join(tmpdir(), 'btm-'));
  try {
    const S = loadSampleCapsule();
    const modified: Capsule = {
      ...S,
      request: {
        ...S.request,
        body: { email: 'ashok.bhadra@example.com' },
      },
    };
    writeEvent(tmp, modified);
    const logs: string[] = [];
    t.mock.method(console, 'log', (...args: unknown[]) => {
      logs.push(args.map(String).join(' '));
    });
    const code = await replay(HERO, tmp);
    assert.equal(code, 1);
    assert.equal(logs[logs.length - 1]?.startsWith('Not reproduced: the request passed with status 200'), true);
  } finally {
    restoreEnv(saved);
    rmSync(tmp, { recursive: true, force: true });
  }
});

test('RP2', async (t) => {
  const saved = saveEnv();
  const tmp = mkdtempSync(join(tmpdir(), 'btm-'));
  try {
    const errs: string[] = [];
    t.mock.method(console, 'error', (...args: unknown[]) => {
      errs.push(args.map(String).join(' '));
    });
    const code = await replay('XYZ', tmp);
    assert.equal(code, 2);
    assert.deepEqual(errs, ['replay: XYZ is not a ticket id (32 lowercase hex characters)']);
  } finally {
    restoreEnv(saved);
    rmSync(tmp, { recursive: true, force: true });
  }
});

test('RP3', async (t) => {
  const saved = saveEnv();
  const tmp = mkdtempSync(join(tmpdir(), 'btm-'));
  try {
    const S = loadSampleCapsule();
    const modified: Capsule = {
      ...S,
      request: {
        ...S.request,
        body: { email: 'kiran.rao@example.com' },
      },
    };
    writeEvent(tmp, modified);
    const logs: string[] = [];
    t.mock.method(console, 'log', (...args: unknown[]) => {
      logs.push(args.map(String).join(' '));
    });
    const code = await replay(HERO, tmp);
    assert.equal(code, 4);
    assert.equal(logs.some((l) => l.startsWith('Response:')), false);
    assert.equal(
      logs[logs.length - 1]?.startsWith('Inconclusive: the app read a key the capture never saw (AppTable ACCT#'),
      true,
    );
  } finally {
    restoreEnv(saved);
    rmSync(tmp, { recursive: true, force: true });
  }
});
