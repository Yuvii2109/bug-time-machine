import { createHash } from 'node:crypto';
import type { Capsule } from '@btm/shared';
import { DROPPED, STAND_IN_KEPT, STAND_IN_NOT_KEPT } from '@btm/shared';
import { applyShape } from './shape.ts';
import { setAtPath } from './paths.ts';
import { emailStandIn } from './fake-capsule.ts';

export function refake(capsule: Capsule, n: number): Capsule {
  if (n === 0) {
    return structuredClone(capsule);
  }

  let result = structuredClone(capsule);
  const ids = result.standIns.filter((standIn) => standIn.kind === 'email').map((standIn) => standIn.id);
  const claimed = new Set<string>();
  for (const id of ids) {
    const standIn = result.standIns.find((candidate) => candidate.id === id);
    if (standIn === undefined) {
      continue;
    }
    const current = standIn.canonical;
    const originalDomain = current.slice(current.lastIndexOf('@') + 1);
    const seedText = `refake|${n}|${id}|${current}`;
    let replacement: string | null = null;
    for (let attempt = 0; attempt <= 20; attempt += 1) {
      const suffix = attempt === 0 ? '' : `|${attempt}`;
      const seed = createHash('sha256').update(seedText + suffix).digest();
      const candidate = emailStandIn(current, seed);
      const domain = candidate.slice(candidate.lastIndexOf('@') + 1);
      if (candidate !== current && domain !== originalDomain && !claimed.has(candidate)) {
        replacement = candidate;
        break;
      }
    }
    if (replacement === null) {
      result = dropStandIn(result, id);
    } else {
      claimed.add(replacement);
      result = rebuildCopies(result, id, replacement);
    }
  }
  return result;
}

export function rebuildCopies(capsule: Capsule, standInId: string, newCanonical: string): Capsule {
  let result = structuredClone(capsule);
  const standIn = result.standIns.find((candidate) => candidate.id === standInId);
  if (standIn === undefined || standIn.kind === 'secret') {
    return result;
  }
  standIn.canonical = newCanonical;
  const kind = standIn.kind === 'email' ? 'email' : 'text';
  for (let index = 0; index < standIn.copies.length; index += 1) {
    const copy = standIn.copies[index];
    if (copy === undefined || copy.shape === null) {
      continue;
    }
    const value = applyShape(newCanonical, copy.shape, kind);
    result = setAtPath(result, copy.path, value);
    const updated = result.standIns.find((candidate) => candidate.id === standInId);
    if (updated !== undefined) {
      updated.copies[index] = { ...copy, value };
    }
  }
  return result;
}

function dropStandIn(capsule: Capsule, standInId: string): Capsule {
  let result = structuredClone(capsule);
  const standIn = result.standIns.find((candidate) => candidate.id === standInId);
  if (standIn === undefined) {
    return result;
  }
  standIn.kind = 'secret';
  standIn.canonical = DROPPED;
  standIn.kept = [...STAND_IN_KEPT.secret];
  standIn.notKept = [...STAND_IN_NOT_KEPT.secret];
  for (let index = 0; index < standIn.copies.length; index += 1) {
    const copy = standIn.copies[index];
    if (copy === undefined) {
      continue;
    }
    result = setAtPath(result, copy.path, DROPPED);
    const updated = result.standIns.find((candidate) => candidate.id === standInId);
    if (updated !== undefined) {
      updated.copies[index] = { ...copy, value: DROPPED, shape: null };
    }
  }
  return result;
}
