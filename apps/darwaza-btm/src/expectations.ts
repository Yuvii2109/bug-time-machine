import type { ExpectationRule, RouteKey } from '@btm/shared';

export const storedAmountEqualsScreen: ExpectationRule = {
  id: '',
  text: '',
  holds: (ctx) => {
    throw new Error('not implemented');
  },
};

export const expectations: Record<RouteKey, ExpectationRule> = {};
