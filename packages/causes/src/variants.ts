import type { Capsule, FlipGroup, FlipId, PropertyId } from '@btm/shared';
import { describeShort } from '@btm/shared';
import { getAtPath, refake, setAtPath } from '@btm/replay';
import { EMAIL_SHAPE_FLIPS } from './flips/email-shape.ts';
import { propertiesOf } from './properties.ts';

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
  const variants: Variant[] = [];
  const detail = capsule.fingerprints[field] === undefined
    ? 'unknown'
    : describeShort(capsule.fingerprints[field]).split(' · ').slice(1).join(' · ');

  for (let name = 1; name <= 8; name += 1) {
    const capsuleCopy = refake(capsule, name);
    const value = getAtPath(capsuleCopy, field);
    variants.push({
      flip: 'as-reported',
      group: 'as-reported',
      label: `As reported (${detail})`,
      casing: null,
      param: null,
      name,
      applicable: true,
      capsule: capsuleCopy,
      properties: typeof value === 'string' ? propertiesOf(value) : [],
    });
  }

  if (field === '') return variants;
  const original = getAtPath(capsule, field);
  if (typeof original !== 'string') return variants;

  for (const flip of EMAIL_SHAPE_FLIPS) {
    const originalValue = flip.apply(original);
    if (originalValue === original) {
      if (flip.showWhenNa) {
        variants.push({
          flip: flip.id,
          group: 'shape',
          label: flip.label,
          casing: null,
          param: null,
          name: 0,
          applicable: false,
          capsule: structuredClone(capsule),
          properties: [],
        });
      }
      continue;
    }

    for (let name = 1; name <= 8; name += 1) {
      const base = refake(capsule, name);
      const value = getAtPath(base, field);
      if (typeof value !== 'string') continue;
      const changed = flip.apply(value);
      const variantCapsule = setAtPath(base, field, changed);
      variants.push({
        flip: flip.id,
        group: 'shape',
        label: flip.label,
        casing: null,
        param: null,
        name,
        applicable: true,
        capsule: variantCapsule,
        properties: propertiesOf(changed),
      });
    }
  }
  return variants;
}
