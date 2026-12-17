import type { Deleted, Episode, Ref } from '@btm/shared';
import type { SendResult } from './index.ts';

export function canSend(lastSentAt: number | null, now: number): boolean {
  throw new Error('not implemented');
}

export function postEpisode(endpoint: string, episode: Episode, fetchFn: typeof fetch): Promise<SendResult> {
  return Promise.reject(new Error('not implemented'));
}

export function discardTicket(endpoint: string, ref: Ref, fetchFn: typeof fetch): Promise<Deleted | null> {
  return Promise.reject(new Error('not implemented'));
}
