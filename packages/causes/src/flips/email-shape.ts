import type { FlipId } from '@btm/shared';

export interface ShapeFlip {
  id: FlipId;
  label: string;
  showWhenNa: boolean;
  naNote: string;
  apply: (value: string) => string;
}

export const EMAIL_SHAPE_FLIPS: readonly ShapeFlip[] = [];
