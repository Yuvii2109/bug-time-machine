import type { HttpApiEvent } from '@btm/shared';

export function reduceEvent(event: HttpApiEvent, allowHeaders: readonly string[]): HttpApiEvent {
  throw new Error('not implemented');
}
