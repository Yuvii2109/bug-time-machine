import { SOCIETY_TZ_DEFAULT } from '@btm/shared';
import type { ExpectationRule, RouteKey } from '@btm/shared';

const DAY_MS = 86_400_000;

/** Bug #2 (CONTRACTS 5.3.5): the paise stored by the AT3 write must match the amount as typed, group separators removed. */
export const storedAmountEqualsScreen: ExpectationRule = {
  id: 'stored-amount-equals-screen',
  text: 'The stored amount equals the amount on screen',
  holds: (ctx) => {
    const write = ctx.writes.find(
      (w) => w.table === 'AppTable' && typeof w.item.sk === 'string' && w.item.sk.startsWith('PAY#'),
    );
    if (write === undefined) return true;
    const body = ctx.body;
    if (body === null || typeof body !== 'object' || Array.isArray(body)) return true;
    const amount = body.amount;
    if (typeof amount !== 'string') return true;
    return write.item.amountPaise === Math.round(Number(amount.replace(/[, ]/g, '')) * 100);
  },
};

/** Bug #3 (CONTRACTS 5.3.6): the AT4 pass date must be the chosen day in the society's time zone, not in UTC. */
export const validOnMatchesSocietyDate: ExpectationRule = {
  id: 'valid-on-matches-society-date',
  text: "The pass date matches the chosen day in the society's time zone",
  holds: (ctx) => {
    const write = ctx.writes.find((w) => w.table === 'AppTable' && w.item.sk === 'PASS');
    if (write === undefined) return true;
    const tz = ctx.env.SOCIETY_TZ;
    const zone = typeof tz === 'string' && tz !== '' ? tz : SOCIETY_TZ_DEFAULT;
    const body = ctx.body;
    const when = body !== null && typeof body === 'object' && !Array.isArray(body) ? body.when : undefined;
    const instant = ctx.timeEpoch + (when === 'tomorrow' ? DAY_MS : 0);
    const expected = new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(instant);
    return write.item.validOn === expected;
  },
};

export const expectations: Record<RouteKey, ExpectationRule> = {
  'POST /api/app/dues/pay': storedAmountEqualsScreen,
  'POST /api/app/guests/preapprove': validOnMatchesSocietyDate,
};
