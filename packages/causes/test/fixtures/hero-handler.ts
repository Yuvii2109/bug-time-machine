import type { AppHandler, Capsule, ReplayTarget, WithTimeMachineOptions } from '@btm/shared';
import { AppError, jsonResult, SIGNATURE_RE } from '@btm/shared';
import { readFileSync } from 'node:fs';
import { activeFakeTable, eventFromCapsule, replayBlockOf, runReplay } from '@btm/replay';

export const HERO_TEST_SIGNATURE = 'NO_SUCH_ID @ signIn, packages/causes/test/fixtures/hero-handler.ts:14';
export const HERO_OPTIONS: WithTimeMachineOptions = { app: 'darwaza', captureCodes: ['NO_SUCH_ID'], tables: { AppTable: 'AppTable' } };

async function signIn(email: string) {
  const table = activeFakeTable();
  if (table === null) throw new Error('hero-handler runs only inside a replay');
  const row = table.get('AppTable', { pk: 'ACCT#' + email, sk: 'ACCOUNT' });

  if (row === null) {
    throw new AppError('NO_SUCH_ID', 404);
  }
  return jsonResult(200, { userId: row.userId ?? null });
}

export const heroApp: AppHandler = async (event) => {
  const parsed: unknown = event.body === undefined ? null : JSON.parse(event.body);
  if (!isEmailBody(parsed)) throw new AppError('BAD_EMAIL', 400);
  return signIn(parsed.email);
};

function isEmailBody(value: unknown): value is { email: string } {
  return typeof value === 'object'
    && value !== null
    && !Array.isArray(value)
    && typeof (value as Record<string, unknown>).email === 'string';
}

export const heroTarget: ReplayTarget = { app: heroApp, btmOptions: HERO_OPTIONS };

const previousReplayAllowed = process.env.BTM_REPLAY_ALLOWED;
process.env.BTM_REPLAY_ALLOWED = 'true';
const sample = JSON.parse(
  readFileSync(import.meta.dirname + '/../../../../fixtures/capsules/hero.sample.json', 'utf8'),
) as Capsule;
const replay = await runReplay(heroTarget, eventFromCapsule(sample), replayBlockOf(sample), { silence: true });
if (previousReplayAllowed === undefined) {
  delete process.env.BTM_REPLAY_ALLOWED;
} else {
  process.env.BTM_REPLAY_ALLOWED = previousReplayAllowed;
}
if (replay.kind !== 'failure') throw new Error('hero fixture did not reproduce');

const replaySignature = replay.signature;

export function heroTestCapsule(): Capsule {
  const capsule = structuredClone(sample);
  capsule.signature = replaySignature;
  capsule.site = siteOf(replaySignature);
  return capsule;
}

function siteOf(signature: string): Capsule['site'] {
  const match = SIGNATURE_RE.exec(signature);
  if (match === null || match[2] === undefined || match[3] === undefined || match[4] === undefined) {
    return null;
  }
  return { fn: match[2], path: match[3], line: Number(match[4]) };
}
