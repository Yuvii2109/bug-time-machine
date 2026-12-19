import type { Capsule, FlipGroup, FlipId, PropertyId } from '@btm/shared';
import { describeShort, NAMES_PER_FLIP } from '@btm/shared';
import { getAtPath, rebuildCopies, refake, setAtPath } from '@btm/replay';
import { EMAIL_IDENTITY_FLIPS } from './flips/email-identity.ts';
import { EMAIL_SHAPE_FLIPS } from './flips/email-shape.ts';
import { NUMBER_FLIPS, numberPropertiesOf } from './flips/number.ts';
import { statePropertiesOf, stateTarget, stateVariants } from './flips/state.ts';
import type { StateTarget } from './flips/state.ts';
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
  // A-T16b rule 4: a number-like field gets number properties and number flips only (no email flips).
  const isNumber = fingerprint?.kind === 'number-like';
  const propertiesOfValue = isNumber ? numberPropertiesOf : propertiesOf;
  // A-T20 rule 3: state flips only when there is no field and no expectation, and a hinted row was found.
  const state = field === '' && capsule.expectation === null ? stateTarget(capsule) : null;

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
      properties: state !== null
        ? asReportedStateProperties(capsuleCopy, state)
        : typeof value === 'string' ? propertiesOfValue(value) : [],
    });
  }

  if (state !== null) return [...variants, ...stateVariants(capsule, state)];
  if (field === '') return variants;
  const original = getAtPath(capsule, field);
  if (typeof original !== 'string') return variants;
  if (isNumber) return [...variants, ...numberVariants(capsule, field, original)];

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

  const originalStandIn = capsule.standIns.find((standIn) =>
    standIn.copies.some((copy) => copy.path === field),
  );
  if (originalStandIn === undefined) return variants;

  for (const flip of EMAIL_IDENTITY_FLIPS) {
    if (flip.apply(originalStandIn.canonical) === null) continue;

    for (const casing of ['recorded', 'lower'] as const) {
      for (let name = 1; name <= NAMES_PER_FLIP; name += 1) {
        const base = refake(capsule, name);
        const standIn = base.standIns.find((candidate) => candidate.id === originalStandIn.id);
        if (standIn === undefined) continue;
        const changed = flip.apply(standIn.canonical);
        if (changed === null) throw new Error(`identity flip n/a for name ${name}`);

        let variantCapsule = rebuildCopies(base, standIn.id, changed);
        if (casing === 'lower') {
          const input = getAtPath(variantCapsule, field);
          if (typeof input !== 'string') continue;
          const lowered = input.toLowerCase();
          variantCapsule = setAtPath(variantCapsule, field, lowered);
          const updatedStandIn = variantCapsule.standIns.find((candidate) => candidate.id === standIn.id);
          const inputCopy = updatedStandIn?.copies.find((copy) => copy.path === field);
          if (inputCopy !== undefined) inputCopy.value = lowered;
        }

        const value = getAtPath(variantCapsule, field);
        variants.push({
          flip: flip.id,
          group: 'identity',
          label: `${flip.label}, ${casing === 'lower' ? 'lowercase' : 'recorded casing'}`,
          casing,
          param: null,
          name,
          applicable: true,
          capsule: variantCapsule,
          properties: typeof value === 'string' ? [...propertiesOf(value), flip.property] : [flip.property],
        });
      }
    }
  }
  return variants;
}

function numberVariants(capsule: Capsule, field: string, original: string): Variant[] {
  const variants: Variant[] = [];
  for (const flip of NUMBER_FLIPS) {
    // n/a is decided on the name-0 value; an n/a number flip is never shown.
    if (flip.apply(original) === original) continue;

    for (let name = 1; name <= NAMES_PER_FLIP; name += 1) {
      const base = refake(capsule, name);
      const value = getAtPath(base, field);
      if (typeof value !== 'string') continue;
      const changed = flip.apply(value);
      variants.push({
        flip: flip.id,
        group: 'number',
        label: flip.label,
        casing: null,
        param: null,
        name,
        applicable: true,
        capsule: setAtPath(base, field, changed),
        properties: numberPropertiesOf(changed),
      });
    }
  }
  return variants;
}

// A-T20 rule 5: the as-reported properties are those of the stored row in that variant's capsule.
function asReportedStateProperties(capsule: Capsule, state: StateTarget): PropertyId[] {
  const outcome = capsule.dbTape[state.i]?.outcome;
  return outcome?.kind === 'found' ? statePropertiesOf(outcome.item, state.prefix, null) : [];
}
