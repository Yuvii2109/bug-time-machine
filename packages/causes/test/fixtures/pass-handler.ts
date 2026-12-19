import type { AppHandler, Capsule, HttpResult, Item, ReplayTarget, StandIn, WithTimeMachineOptions } from '@btm/shared';
import { AppError, HEADER_USER, jsonResult, SIGNATURE_RE, STAND_IN_KEPT, STAND_IN_NOT_KEPT } from '@btm/shared';
import { readFileSync } from 'node:fs';
import { activeFakeTable, copyShapeOf, eventFromCapsule, replayBlockOf, runReplay } from '@btm/replay';
// Sibling modules with a top-level await load at the same time. Importing me-handler.ts (which imports
// hero-handler.ts) makes their load replays finish first, so no two replays save each other's frozen
// clock or silenced logs.
import './me-handler.ts';

// A fictional Devanagari guest name (11 code points), written as escapes.
export const PASS_GUEST_NAME = '\u{0938}\u{0941}\u{0928}\u{0940}\u{0924}\u{093e} \u{0926}\u{0947}\u{0935}\u{0940}';

export const PASS_OPTIONS: WithTimeMachineOptions = { app: 'darwaza', captureCodes: [], tables: { AppTable: 'AppTable' } };

// Test-only app with bug #5 (A-T21): the guest pass token uses btoa, which accepts only code points up to U+00FF.
export const passApp: AppHandler = async (event) => {
  const user = event.headers[HEADER_USER];
  if (typeof user !== 'string') throw new AppError('NO_SESSION', 401);
  const id = event.pathParameters?.id;
  if (typeof id !== 'string') throw new AppError('BAD_ID', 400);
  const table = activeFakeTable();
  if (table === null) throw new Error('pass-handler runs only inside a replay');
  const row = table.get('AppTable', { pk: 'PASS#' + id, sk: 'PASS' });
  if (row === null || row.userId !== user) throw new AppError('NO_SUCH_PASS', 404);
  return getGuestPass(row);
};

function getGuestPass(r: Item): HttpResult {
  // The bug line of CONTRACTS 5.3.4: btoa throws InvalidCharacterError for a character above U+00FF.
  const token = btoa(JSON.stringify({ g: r.guestName, f: r.flat, d: r.validOn }));
  return jsonResult(200, {
    passId: r.passId ?? null,
    guestName: r.guestName ?? null,
    validOn: r.validOn ?? null,
    token,
  });
}

export const passTarget: ReplayTarget = { app: passApp, btmOptions: PASS_OPTIONS };

export function storedTextStandIn(path: string, value: string): StandIn {
  return {
    id: 'v1',
    kind: 'text',
    canonical: value,
    kept: [...STAND_IN_KEPT.text],
    notKept: [...STAND_IN_NOT_KEPT.text],
    copies: [{ path, role: 'stored', value, shape: copyShapeOf(value, 'text') }],
  };
}

const hero = JSON.parse(
  readFileSync(import.meta.dirname + '/../../../../fixtures/capsules/hero.sample.json', 'utf8'),
) as Capsule;
const sample: Capsule = {
  ...hero,
  request: {
    method: 'GET',
    routeKey: 'GET /api/app/guests/{id}/pass',
    rawPath: '/api/app/guests/p_0123456789abcdef/pass',
    pathParameters: { id: 'p_0123456789abcdef' },
    headers: { [HEADER_USER]: 'u_7c1e4a9b2d5f8036' },
    body: null,
  },
  response: { statusCode: 500, code: null },
  trigger: { kind: 'exception' },
  labels: { route: 'this request', storedBy: {} },
  fingerprints: {},
  probes: [],
  sceneFacts: {},
  expectation: null,
  logs: [],
  dbTape: [{
    i: 0,
    op: 'GetItem',
    table: 'AppTable',
    input: { Key: { pk: 'PASS#p_0123456789abcdef', sk: 'PASS' } },
    outcome: {
      kind: 'found',
      item: {
        pk: 'PASS#p_0123456789abcdef',
        sk: 'PASS',
        passId: 'p_0123456789abcdef',
        userId: 'u_7c1e4a9b2d5f8036',
        flat: 'D-374',
        guestName: PASS_GUEST_NAME,
        phone: '+91 98765 43210',
        when: 'tomorrow',
        validOn: '2026-12-18',
        createdAt: '2026-12-17T14:30:00.000Z',
      },
    },
  }],
  standIns: [storedTextStandIn('dbTape[0].outcome.item.guestName', PASS_GUEST_NAME)],
};

const previousReplayAllowed = process.env.BTM_REPLAY_ALLOWED;
process.env.BTM_REPLAY_ALLOWED = 'true';
const replay = await runReplay(passTarget, eventFromCapsule(sample), replayBlockOf(sample));
if (previousReplayAllowed === undefined) {
  delete process.env.BTM_REPLAY_ALLOWED;
} else {
  process.env.BTM_REPLAY_ALLOWED = previousReplayAllowed;
}
if (replay.kind !== 'failure') throw new Error('pass fixture did not reproduce');

const replaySignature = replay.signature;

export function passTestCapsule(): Capsule {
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
