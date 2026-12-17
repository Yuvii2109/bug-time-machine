import type { CopyShape, SegmentCase } from '@btm/shared';
import { splitPrefix } from './canonical.ts';

type ShapeKind = 'email' | 'text';

const LOWER: SegmentCase = { c: 'lower' };
const SPACE_RE = /^\s$/u;
const SEPARATOR_RE = /^[._+-]$/u;
const CASED_RE = /^[\p{Lu}\p{Lt}\p{Ll}]$/u;
const LOWER_LETTER_RE = /^\p{Ll}$/u;
const FIRST_LOWER_RE = /\p{Ll}/u;

// "space" as in CONTRACTS 3.2: matches /\s/u and is not U+FEFF.
function isSpace(ch: string): boolean {
  return ch !== '﻿' && SPACE_RE.test(ch);
}

function isSeparator(ch: string): boolean {
  return SEPARATOR_RE.test(ch) || isSpace(ch);
}

function splitSpaces(rest: string): { lead: string; core: string; trail: string } {
  const chars = [...rest];
  let start = 0;
  while (start < chars.length && isSpace(chars[start] ?? '')) start += 1;
  let end = chars.length;
  while (end > start && isSpace(chars[end - 1] ?? '')) end -= 1;
  return {
    lead: chars.slice(0, start).join(''),
    core: chars.slice(start, end).join(''),
    trail: chars.slice(end).join(''),
  };
}

// email: [local part, domain], split at the last "@"; text: one part.
function partsOf(core: string, kind: ShapeKind): string[] {
  if (kind === 'text') return [core];
  const at = core.lastIndexOf('@');
  return at < 0 ? [core] : [core.slice(0, at), core.slice(at + 1)];
}

// Segments are the runs between separators; separators[i] follows segments[i].
function splitSegments(part: string): { segments: string[]; separators: string[] } {
  const segments: string[] = [];
  const separators: string[] = [];
  let current = '';
  for (const ch of part) {
    if (isSeparator(ch)) {
      segments.push(current);
      separators.push(ch);
      current = '';
    } else {
      current += ch;
    }
  }
  segments.push(current);
  return { segments, separators };
}

function caseOf(segment: string): SegmentCase {
  const upper = [...segment].filter((ch) => CASED_RE.test(ch)).map((ch) => !LOWER_LETTER_RE.test(ch));
  if (upper.every((u) => !u)) return { c: 'lower' };
  if (upper.length >= 2 && upper.every((u) => u)) return { c: 'upper' };
  if (upper[0] === true && upper.slice(1).every((u) => !u)) return { c: 'title' };
  return { c: 'mask', mask: upper.map((u) => (u ? 'U' : 'l')).join('') };
}

function applyCase(segment: string, segmentCase: SegmentCase): string {
  switch (segmentCase.c) {
    case 'lower':
      return segment.toLowerCase();
    case 'upper':
      return segment.toUpperCase();
    case 'title':
      return segment.toLowerCase().replace(FIRST_LOWER_RE, (ch) => ch.toUpperCase());
    case 'mask': {
      let k = 0;
      let out = '';
      for (const ch of segment) {
        if (CASED_RE.test(ch)) {
          out += segmentCase.mask[k] === 'U' ? ch.toUpperCase() : ch.toLowerCase();
          k += 1;
        } else {
          out += ch;
        }
      }
      return out;
    }
  }
}

export function copyShapeOf(value: string, kind: ShapeKind): CopyShape {
  const { prefix, rest } = splitPrefix(value);
  const { lead, core, trail } = splitSpaces(rest);
  const form = core === core.normalize('NFD') && core !== core.normalize('NFC') ? 'NFD' : 'NFC';
  const parts = partsOf(core, kind).map((part) => splitSegments(part).segments.map(caseOf));
  return { prefix, lead, trail, form, parts };
}

export function applyShape(canonicalValue: string, shape: CopyShape, kind: ShapeKind): string {
  const core = partsOf(canonicalValue, kind)
    .map((part, p) => {
      const { segments, separators } = splitSegments(part);
      return segments
        .map((segment, i) => applyCase(segment, shape.parts[p]?.[i] ?? LOWER) + (separators[i] ?? ''))
        .join('');
    })
    .join('@');
  return shape.prefix + shape.lead + core.normalize(shape.form) + shape.trail;
}
