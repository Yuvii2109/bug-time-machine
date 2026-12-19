import { createHash } from 'node:crypto';
import type { Capsule, StandIn } from '@btm/shared';
import { DROPPED, STAND_IN_KEPT, STAND_IN_NOT_KEPT } from '@btm/shared';
import { applyShape } from './shape.ts';
import { setAtPath } from './paths.ts';
import { emailStandIn } from './fake-capsule.ts';
import { textStandIn } from './text.ts';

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
  // A-T17 rule 5: then the text stand-ins, in id order.
  const textIds = result.standIns.filter((standIn) => standIn.kind === 'text').map((standIn) => standIn.id);
  for (const id of textIds) {
    const standIn = result.standIns.find((candidate) => candidate.id === id);
    if (standIn === undefined) {
      continue;
    }
    const replacement = refakeText(standIn, n, claimed);
    claimed.add(replacement);
    result = rebuildCopies(result, id, replacement);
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

// A-T17 rule 5. A null from textStandIn, or a copy whose code point count would change once its
// shape is applied, counts as a failed claim. After 20 more attempts the current canonical stays.
function refakeText(standIn: StandIn, n: number, claimed: Set<string>): string {
  const current = standIn.canonical;
  const count = [...current].length;
  for (let attempt = 0; attempt <= 20; attempt += 1) {
    const bytes = refakeTextBytes(`refake|${n}|${standIn.id}|${current}|${attempt}`, count);
    const candidate = textStandIn(current, bytes);
    if (candidate === null || candidate === current || claimed.has(candidate)) {
      continue;
    }
    const keepsLength = standIn.copies.every((copy) => copy.shape === null
      || [...applyShape(candidate, copy.shape, 'text')].length === [...copy.value].length);
    if (keepsLength) {
      return candidate;
    }
  }
  return current;
}

// SHA-256 of the seed text + '|' + b for b = 0, 1, 2, ..., joined until there is one byte per code point.
function refakeTextBytes(seedText: string, count: number): Uint8Array {
  const blocks: Uint8Array[] = [];
  for (let block = 0; block * 32 < count; block += 1) {
    blocks.push(createHash('sha256').update(`${seedText}|${block}`).digest());
  }
  return Buffer.concat(blocks);
}
