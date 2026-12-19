import type { AppHandler, Capsule, ExpectationRule, JsonValue, ReplayTarget, WithTimeMachineOptions } from '@btm/shared';
import { HEADER_USER, jsonResult, SOCIETY_TZ_DEFAULT } from '@btm/shared';
import { readFileSync } from 'node:fs';
import { activeFakeTable } from '@btm/replay';

// Test-only copy of the CONTRACTS 5.3.6 expectation (A-T19 rule 7): @btm/causes never imports @btm/darwaza-btm.
const validOnMatchesSocietyDate: ExpectationRule = {
  id: 'valid-on-matches-society-date',
  text: "The pass date matches the chosen day in the society's time zone",
  holds: (ctx) => {
    const write = ctx.writes.find((entry) => entry.table === 'AppTable' && entry.item.sk === 'PASS');
    if (write === undefined) return true;
    const societyTz = ctx.env.SOCIETY_TZ;
    const zone = typeof societyTz === 'string' && societyTz !== '' ? societyTz : SOCIETY_TZ_DEFAULT;
    const shift = whenOf(ctx.body) === 'tomorrow' ? 86_400_000 : 0;
    const expected = new Intl.DateTimeFormat('en-CA', { timeZone: zone }).format(ctx.timeEpoch + shift);
    return write.item.validOn === expected;
  },
};

export const PREAPPROVE_OPTIONS: WithTimeMachineOptions = {
  app: 'darwaza',
  captureCodes: [],
  tables: { AppTable: 'AppTable' },
  expectations: { 'POST /api/app/guests/preapprove': validOnMatchesSocietyDate },
};

// Test-only app with bug #3 (A-T19): the pass date is the UTC date, not the society's date.
// It runs only inside a replay, where the clock is frozen at the capsule's instant.
export const preapproveApp: AppHandler = async (event) => {
  const body = (event.body === undefined ? null : JSON.parse(event.body)) as JsonValue;
  const when = whenOf(body);
  const today = new Date().toISOString().slice(0, 10);
  const validOn = when === 'tomorrow'
    ? new Date(Date.parse(today + 'T00:00:00.000Z') + 86_400_000).toISOString().slice(0, 10)
    : today;
  const table = activeFakeTable();
  if (table === null) throw new Error('preapprove-handler runs only inside a replay');
  table.put('AppTable', { pk: 'PASS#p_0123456789abcdef', sk: 'PASS', validOn }, 'none');
  return jsonResult(201, { validOn });
};

export const preapproveTarget: ReplayTarget = { app: preapproveApp, btmOptions: PREAPPROVE_OPTIONS };

function whenOf(value: JsonValue | null): JsonValue | undefined {
  return isPlainObject(value) ? value.when : undefined;
}

function isPlainObject(value: JsonValue | null): value is { [key: string]: JsonValue } {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function nightTestCapsule(): Capsule {
  const sample = JSON.parse(
    readFileSync(import.meta.dirname + '/../../../../fixtures/capsules/hero.sample.json', 'utf8'),
  ) as Capsule;
  return {
    ...sample,
    request: {
      method: 'POST',
      routeKey: 'POST /api/app/guests/preapprove',
      rawPath: '/api/app/guests/preapprove',
      pathParameters: {},
      headers: { 'content-type': 'application/json', [HEADER_USER]: 'u_7c1e4a9b2d5f8036' },
      body: { guestName: 'Kiran Rao', phone: '+91 98765 43210', when: 'tomorrow' },
    },
    response: { statusCode: 201, code: null },
    trigger: { kind: 'pending' },
    status: 'pending',
    instant: { timeEpoch: 1797534600000, tz: ':UTC' },
    standIns: [],
    fingerprints: {},
    dbTape: [],
    probes: [],
    sceneFacts: {},
    expectation: {
      id: 'valid-on-matches-society-date',
      text: "The pass date matches the chosen day in the society's time zone",
      held: false,
    },
    signature: 'EXPECTATION_FAILED/valid-on-matches-society-date @ unknown',
    site: null,
  };
}
