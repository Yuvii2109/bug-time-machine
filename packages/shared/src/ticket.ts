import type { Item, Ticket } from './types.ts';

export function ticketFromItems(items: readonly Item[], nowEpochSeconds: number): Ticket | null {
  throw new Error('not implemented');
}
