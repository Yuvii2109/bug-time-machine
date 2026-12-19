import type { FlipId, PropertyId } from '@btm/shared';

export interface NumberFlip { id: FlipId; label: string; apply: (value: string) => string }

export const NUMBER_FLIPS: readonly NumberFlip[] = [];

export function numberPropertiesOf(value: string): PropertyId[] {
  throw new Error('not implemented');
}
