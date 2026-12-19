import type { AppHandler, Capsule, ExpectationRule, JsonValue, WithTimeMachineOptions } from '@btm/shared';
import { AppError, fingerprint, HEADER_USER, jsonResult } from '@btm/shared';
import { readFileSync } from 'node:fs';
import { activeFakeTable } from '@btm/replay';

// Test-only copy of the CONTRACTS 5.3.5 expectation (A-T16b rule 7): @btm/causes never imports @btm/darwaza-btm.
const storedAmountEqualsScreen: ExpectationRule = {
  id: 'stored-amount-equals-screen',
  text: 'The stored amount equals the amount on screen',
  holds: (ctx) => {
    const write = ctx.writes.find((entry) =>
      entry.table === 'AppTable' && typeof entry.item.sk === 'string' && entry.item.sk.startsWith('PAY#'),
    );
    if (write === undefined) return true;
    if (!isPlainObject(ctx.body)) return true;
    const amount = ctx.body.amount;
    if (typeof amount !== 'string') return true;
    return write.item.amountPaise === Math.round(Number(amount.replace(/[, ]/g, '')) * 100);
  },
};

export const PAY_OPTIONS: WithTimeMachineOptions = {
  app: 'darwaza',
  captureCodes: [],
  tables: { AppTable: 'AppTable' },
  expectations: { 'POST /api/app/dues/pay': storedAmountEqualsScreen },
};

// Test-only app with bug #2 (A-T16b): parseFloat stops at the first comma, so '1,00,000' is stored as 100 paise.
export const payApp: AppHandler = async (event) => {
  const user = event.headers[HEADER_USER];
  if (user === undefined) throw new AppError('NO_SESSION', 401);
  const body = (event.body === undefined ? null : JSON.parse(event.body)) as JsonValue;
  if (!isPlainObject(body) || typeof body.amount !== 'string') throw new AppError('BAD_AMOUNT', 400);
  const amount = parseFloat(body.amount);
  if (!(amount > 0)) throw new AppError('BAD_AMOUNT', 400);
  const table = activeFakeTable();
  if (table === null) throw new Error('pay-handler runs only inside a replay');
  const amountPaise = Math.round(amount * 100);
  table.put('AppTable', { pk: 'USER#' + user, sk: 'PAY#pay_0123456789abcdef', amountPaise }, 'none');
  return jsonResult(201, { amountPaise });
};

function isPlainObject(value: JsonValue | null): value is { [key: string]: JsonValue } {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function payTestCapsule(): Capsule {
  const sample = JSON.parse(
    readFileSync(import.meta.dirname + '/../../../../fixtures/capsules/hero.sample.json', 'utf8'),
  ) as Capsule;
  return {
    ...sample,
    request: {
      method: 'POST',
      routeKey: 'POST /api/app/dues/pay',
      rawPath: '/api/app/dues/pay',
      pathParameters: {},
      headers: { 'content-type': 'application/json', [HEADER_USER]: 'u_7c1e4a9b2d5f8036' },
      body: { head: 'corpus', amount: '1,00,000' },
    },
    response: { statusCode: 201, code: null },
    trigger: { kind: 'pending' },
    status: 'pending',
    standIns: [],
    fingerprints: { 'request.body.amount': fingerprint('1,00,000', 'number-like') },
    dbTape: [],
    probes: [],
    expectation: {
      id: 'stored-amount-equals-screen',
      text: 'The stored amount equals the amount on screen',
      held: false,
    },
    signature: 'EXPECTATION_FAILED/stored-amount-equals-screen @ unknown',
    site: null,
  };
}
