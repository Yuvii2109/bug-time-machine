import type { Capsule, FlipGroup, FlipId, PropertyId } from '@btm/shared';

export interface Variant {
  flip: FlipId;
  group: FlipGroup;
  label: string;
  casing: 'recorded' | 'lower' | null;
  param: string | null;
  name: number;
  applicable: boolean;
  capsule: Capsule;
  properties: PropertyId[];
}

export function buildVariants(capsule: Capsule, field: string): Variant[] {
  void capsule;
  void field;
  throw new Error('not implemented');
}
