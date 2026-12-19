import type { AppHandler, Capsule, HttpResult, Item, ReplayTarget, WithTimeMachineOptions } from '@btm/shared';
import { AppError, DEMO_IMPORTED_USER_ID, HEADER_USER, jsonResult, SIGNATURE_RE } from '@btm/shared';
import { readFileSync } from 'node:fs';
import { activeFakeTable, eventFromCapsule, replayBlockOf, runReplay } from '@btm/replay';
// Sibling modules with a top-level await load at the same time. Importing hero-handler.ts here makes its
// load replay finish first, so the two replays never save each other's frozen clock or silenced logs.
import './hero-handler.ts';

export const ME_OPTIONS: WithTimeMachineOptions = { app: 'darwaza', captureCodes: [], tables: { AppTable: 'AppTable' } };

// Test-only app with bug #4 (A-T20): an imported resident's stored row has no `vehicles` attribute.
export const meApp: AppHandler = async (event) => {
  const user = event.headers[HEADER_USER];
  if (typeof user !== 'string') throw new AppError('NO_SESSION', 401);
  const table = activeFakeTable();
  if (table === null) throw new Error('me-handler runs only inside a replay');
  const row = table.get('AppTable', { pk: 'USER#' + user, sk: 'PROFILE' });
  if (row === null) throw new AppError('NO_SESSION', 401);
  return getMe(row);
};

function getMe(r: Item): HttpResult {
  const vehicles = r.vehicles as { type: string; slot: string }[];
  return jsonResult(200, {
    userId: r.userId ?? null,
    name: r.name ?? null,
    flat: r.flat ?? null,
    // The bug: for the imported row `vehicles` is undefined, so this map throws a TypeError.
    vehicles: vehicles.map((v) => ({ type: v.type, slot: v.slot })),
  });
}

export const meTarget: ReplayTarget = { app: meApp, btmOptions: ME_OPTIONS };

const hero = JSON.parse(
  readFileSync(import.meta.dirname + '/../../../../fixtures/capsules/hero.sample.json', 'utf8'),
) as Capsule;
// The first seed item of CONTRACTS 6.2 (the imported resident), with its fictional name as escapes.
const seedItem: Item = {
  pk: 'USER#' + DEMO_IMPORTED_USER_ID,
  sk: 'PROFILE',
  userId: DEMO_IMPORTED_USER_ID,
  name: '\u{0938}\u{0941}\u{0928}\u{0940}\u{0924}\u{093e} \u{0926}\u{0947}\u{0935}\u{0940}',
  flat: 'D-100',
  phone: '+91 98765 43210',
  importedFrom: 'sheet-2024',
  createdAt: '2024-03-01T00:00:00.000Z',
};
const sample: Capsule = {
  ...hero,
  request: {
    method: 'GET',
    routeKey: 'GET /api/app/me',
    rawPath: '/api/app/me',
    pathParameters: {},
    headers: { [HEADER_USER]: DEMO_IMPORTED_USER_ID },
    body: null,
  },
  response: { statusCode: 500, code: null },
  trigger: { kind: 'exception' },
  labels: { route: 'this request', storedBy: {} },
  standIns: [],
  fingerprints: {},
  probes: [],
  sceneFacts: {},
  expectation: null,
  logs: [],
  dbTape: [{
    i: 0,
    op: 'GetItem',
    table: 'AppTable',
    input: { Key: { pk: 'USER#' + DEMO_IMPORTED_USER_ID, sk: 'PROFILE' } },
    outcome: { kind: 'found', item: seedItem },
  }],
};

const previousReplayAllowed = process.env.BTM_REPLAY_ALLOWED;
process.env.BTM_REPLAY_ALLOWED = 'true';
const replay = await runReplay(meTarget, eventFromCapsule(sample), replayBlockOf(sample));
if (previousReplayAllowed === undefined) {
  delete process.env.BTM_REPLAY_ALLOWED;
} else {
  process.env.BTM_REPLAY_ALLOWED = previousReplayAllowed;
}
if (replay.kind !== 'failure') throw new Error('me fixture did not reproduce');

const replaySignature = replay.signature;

export function meTestCapsule(): Capsule {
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
