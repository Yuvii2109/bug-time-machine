import type { ExpectationRule, RouteKey } from '@btm/shared';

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

export const validOnMatchesSocietyDate: ExpectationRule = {
  id: '',
  text: '',
  holds: (ctx) => {
    throw new Error('not implemented');
  },
};

export const expectations: Record<RouteKey, ExpectationRule> = { 'POST /api/app/dues/pay': storedAmountEqualsScreen };
