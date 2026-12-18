import type { Capsule, FlipGroup, FlipId, PropertyId } from '@btm/shared';
import { describeShort, NAMES_PER_FLIP } from '@btm/shared';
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
  const fingerprint = capsule.fingerprints[field];
  const detail = fingerprint === undefined ? '' : describeShort(fingerprint).split(' · ').slice(1).join(' · ');
  // A-T04a rule 6: with no fingerprint at the field (also when field is ''), the label is exactly `As reported`.
  const label = detail === '' ? 'As reported' : `As reported (${detail})`;

  for (let name = 1; name <= NAMES_PER_FLIP; name += 1) {
    const capsuleCopy = refake(capsule, name);
    const value = getAtPath(capsuleCopy, field);
    variants.push({
      flip: 'as-reported',
      group: 'as-reported',
      label,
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

    for (let name = 1; name <= NAMES_PER_FLIP; name += 1) {
      const base = refake(capsule, name);
      const value = getAtPath(base, field);
      if (typeof value !== 'string') continue;
      const changed = flip.apply(value);
      const variantCapsule = setAtPath(base, field, changed);
      // A-T04a rule 6: the stand-in copy at the field holds the flipped value too (setAtPath returned a copy).
      for (const standIn of variantCapsule.standIns) {
        for (const copy of standIn.copies) {
          if (copy.path === field) copy.value = changed;
        }
      }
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
