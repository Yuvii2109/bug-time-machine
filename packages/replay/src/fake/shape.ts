import type { CopyShape } from '@btm/shared';
import { splitPrefix } from './canonical.ts';

export function copyShapeOf(value: string, kind: 'email' | 'text'): CopyShape {
  const { prefix, rest } = splitPrefix(value);
  let leadingLength = 0;
  while (leadingLength < rest.length && isSpace(rest[leadingLength] ?? '')) {
    leadingLength += 1;
  }
  let trailingLength = rest.length;
  while (trailingLength > leadingLength && isSpace(rest[trailingLength - 1] ?? '')) {
    trailingLength -= 1;
  }
  const leading = rest.slice(0, leadingLength);
  const trailing = rest.slice(trailingLength);
  const core = rest.slice(leading.length, rest.length - trailing.length);
  const form = core === core.normalize('NFD') && core !== core.normalize('NFC') ? 'NFD' : 'NFC';
  const parts = splitParts(core, kind).map((part) => part.map(segmentCase));
  return { prefix, lead: leading, trail: trailing, form, parts };
}

export function applyShape(canonicalValue: string, shape: CopyShape, kind: 'email' | 'text'): string {
  const { rest } = splitPrefix(canonicalValue);
  const [local, domain] = kind === 'email' ? splitEmail(rest) : [rest, undefined];
  const applied = kind === 'email'
    ? `${applyPart(local, shape.parts[0] ?? [])}@${applyPart(domain ?? '', shape.parts[1] ?? [])}`
    : applyPart(local, shape.parts[0] ?? []);
  return shape.prefix + shape.lead + applied.normalize(shape.form) + shape.trail;
}

function splitParts(value: string, kind: 'email' | 'text'): string[][] {
  if (kind === 'email') {
    const [local, domain] = splitEmail(value);
    return [splitSegments(local), splitSegments(domain)];
  }
  return [splitSegments(value)];
}

function splitEmail(value: string): [string, string] {
  const at = value.lastIndexOf('@');
  return at < 0 ? [value, ''] : [value.slice(0, at), value.slice(at + 1)];
}

function splitSegments(value: string): string[] {
  return value.split(/[._+\-\s]/u);
}

function isSpace(character: string): boolean {
  return character !== '\uFEFF' && /\s/u.test(character);
}

function segmentCase(segment: string): CopyShape['parts'][number][number] {
  const letters = [...segment].filter((character) => /\p{Lu}|\p{Lt}|\p{Ll}/u.test(character));
  if (letters.length === 0 || letters.every((letter) => /\p{Ll}/u.test(letter))) {
    return { c: 'lower' };
  }
  if (letters.length >= 2 && letters.every((letter) => /\p{Lu}|\p{Lt}/u.test(letter))) {
    return { c: 'upper' };
  }
  if (/\p{Lu}|\p{Lt}/u.test(letters[0] ?? '')
    && letters.slice(1).every((letter) => /\p{Ll}/u.test(letter))) {
    return { c: 'title' };
  }
  return {
    c: 'mask',
    mask: letters.map((letter) => /\p{Lu}|\p{Lt}/u.test(letter) ? 'U' : 'l').join(''),
  };
}

function applyPart(value: string, shape: CopyShape['parts'][number]): string {
  const segments = splitSegments(value);
  const separators = value.match(/[._+\-\s]/gu) ?? [];
  return segments.map((segment, index) => {
    const result = applySegment(segment, shape[index] ?? { c: 'lower' });
    return index < separators.length ? result + separators[index] : result;
  }).join('');
}

function applySegment(value: string, shape: CopyShape['parts'][number][number]): string {
  if (shape.c === 'lower') {
    return value.toLowerCase();
  }
  if (shape.c === 'upper') {
    return value.toUpperCase();
  }
  if (shape.c === 'title') {
    const titled = value.toLowerCase();
    return titled.replace(/\p{Ll}/u, (letter) => letter.toUpperCase());
  }
  let index = 0;
  return [...value].map((character) => {
    if (!/\p{Lu}|\p{Lt}|\p{Ll}/u.test(character)) {
      return character;
    }
    const upper = shape.mask[index] === 'U';
    index += 1;
    return upper ? character.toUpperCase() : character.toLowerCase();
  }).join('');
}
