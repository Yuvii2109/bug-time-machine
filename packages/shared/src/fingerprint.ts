import { GROUPING_RES, NBSP_CHARS, SCRIPT_NAMES, ZERO_WIDTH_CHARS } from './constants.ts';
import type { CasePattern, FieldKind, Fingerprint, Grouping } from './types.ts';

// Built once at module load (CONTRACTS 4.1: Intl.Segmenter, TextEncoder and u-flag regexes only).
const SEGMENTER = new Intl.Segmenter('en', { granularity: 'grapheme' });
const ENCODER = new TextEncoder();
const CAPITAL_RE = /[\p{Lu}\p{Lt}]/u;
const LOWER_RE = /\p{Ll}/u;
const LETTER_RE = /\p{L}/u;
const MARK_RE = /\p{M}/u;
const LETTER_OR_MARK_RE = /[\p{L}\p{M}]/u;
const DIGIT_RE = /\p{Nd}/u;
const FORMAT_RE = /\p{Cf}/u;
const WHITESPACE_RE = /\s/u;
const RUPEE_PREFIX_RE = /^₹\s*/;
const NBSP_SET = new Set<string>(NBSP_CHARS);
const ZERO_WIDTH_SET = new Set<string>(ZERO_WIDTH_CHARS);
const SHAPE_ESCAPED = new Set(['_', '+', '\\']);
const SCRIPT_RES = SCRIPT_NAMES.map((name) => ({ name, re: new RegExp('\\p{Script=' + name + '}', 'u') }));
const NOT_COMPARED = new Set<keyof Fingerprint>(['maxCodePoint', 'graphemes']);

/** Rule 2: a space matches /\s/u and is not U+FEFF (which counts as zero-width instead). */
function isSpace(c: string): boolean {
  return WHITESPACE_RE.test(c) && c !== '\uFEFF';
}

function countOf(cps: readonly string[], test: (c: string) => boolean): number {
  return cps.filter(test).length;
}

/** 3.2.1 class symbol of one code point, first match wins; null means "copy as a literal". */
function classOf(c: string): string | null {
  if (CAPITAL_RE.test(c)) return 'X';
  if (LOWER_RE.test(c)) return 'x';
  if (LETTER_RE.test(c)) return 'a';
  if (MARK_RE.test(c)) return 'm';
  if (DIGIT_RE.test(c)) return '9';
  if (isSpace(c)) return '_';
  if (FORMAT_RE.test(c)) return 'z';
  return null;
}

/** 3.2.1: a run of 2+ identical class symbols becomes symbol + '+'; literals are escaped and never collapsed. */
function shapeOf(cps: readonly string[]): string {
  let shape = '';
  let prev: string | null = null;
  let collapsed = false;
  for (const c of cps) {
    const symbol = classOf(c);
    if (symbol === null) {
      shape += SHAPE_ESCAPED.has(c) ? '\\' + c : c;
    } else if (symbol !== prev) {
      shape += symbol;
      collapsed = false;
    } else if (!collapsed) {
      shape += '+';
      collapsed = true;
    }
    prev = symbol;
  }
  return shape;
}

/** Rule 4. A word start is index 0, or the previous code point is neither \p{L} nor \p{M}. */
function casePatternOf(cps: readonly string[], capitals: number): CasePattern {
  const hasLower = cps.some((c) => LOWER_RE.test(c));
  if (capitals === 0) return hasLower ? 'lower' : 'none';
  if (!hasLower && capitals >= 2) return 'UPPER';
  const capitalsAtWordStart = cps.every((c, i) => !CAPITAL_RE.test(c) || !LETTER_OR_MARK_RE.test(cps[i - 1] ?? ''));
  return capitalsAtWordStart ? 'Title' : 'mixed';
}

function scriptOf(c: string): string {
  return SCRIPT_RES.find(({ re }) => re.test(c))?.name ?? 'Other';
}

function normalizationOf(value: string, maxCodePoint: number): Fingerprint['normalization'] {
  if (maxCodePoint <= 0x7f) return 'ascii';
  if (value === value.normalize('NFC')) return 'NFC';
  return value === value.normalize('NFD') ? 'NFD' : 'neither';
}

/** Rule 8: grouping on the trimmed value without a leading ₹; Number and parseFloat on the untrimmed value. */
function numberLikeFields(value: string): Required<Pick<Fingerprint, 'grouping' | 'numberResult' | 'parseFloatResult'>> {
  const digits = value.trim().replace(RUPEE_PREFIX_RE, '');
  let grouping: Grouping = digits.includes(',') ? 'irregular' : 'none';
  if (GROUPING_RES.indian.test(digits)) grouping = 'indian';
  else if (GROUPING_RES.western.test(digits)) grouping = 'western';
  else if (GROUPING_RES.spaces.test(digits)) grouping = 'spaces';
  return { grouping, numberResult: String(Number(value)), parseFloatResult: String(parseFloat(value)) };
}

export function fingerprint(value: string, kind: FieldKind): Fingerprint {
  const cps = [...value];
  const spaceFlags = cps.map(isSpace);
  const firstNonSpace = spaceFlags.indexOf(false);
  const leadingSpaces = firstNonSpace === -1 ? cps.length : firstNonSpace;
  const trailingSpaces = firstNonSpace === -1 ? 0 : cps.length - 1 - spaceFlags.lastIndexOf(false);
  const capitals = countOf(cps, (c) => CAPITAL_RE.test(c));
  const scripts = [...new Set(cps.filter((c) => LETTER_RE.test(c)).map(scriptOf))];
  const maxCodePoint = cps.reduce((max, c) => Math.max(max, c.codePointAt(0) ?? 0), 0);
  // Rule 9: one object literal in the key order of CONTRACTS 3.2 (F24 compares JSON.stringify).
  return {
    v: 1,
    kind,
    graphemes: [...SEGMENTER.segment(value)].length,
    codePoints: cps.length,
    utf16: value.length,
    utf8Bytes: ENCODER.encode(value).length,
    letters: countOf(cps, (c) => LETTER_RE.test(c)),
    capitals,
    digits: countOf(cps, (c) => DIGIT_RE.test(c)),
    casePattern: casePatternOf(cps, capitals),
    shape: shapeOf(cps),
    leadingSpaces,
    trailingSpaces,
    innerSpaces: countOf(cps, isSpace) - leadingSpaces - trailingSpaces,
    nbsp: countOf(cps, (c) => NBSP_SET.has(c)),
    zeroWidth: countOf(cps, (c) => ZERO_WIDTH_SET.has(c)),
    scripts,
    mixedScript: scripts.length > 1,
    normalization: normalizationOf(value, maxCodePoint),
    maxCodePoint,
    codePointClass: maxCodePoint <= 0x7f ? 'ascii' : maxCodePoint <= 0xff ? 'latin1' : 'above-latin1',
    commas: countOf(cps, (c) => c === ','),
    dots: countOf(cps, (c) => c === '.'),
    ...(kind === 'number-like' ? numberLikeFields(value) : {}),
  };
}

function sameValue(x: Fingerprint[keyof Fingerprint], y: Fingerprint[keyof Fingerprint]): boolean {
  if (Array.isArray(x) && Array.isArray(y)) return x.length === y.length && x.every((s, i) => s === y[i]);
  return x === y;
}

/** Rule 10: every key present in a or b, except maxCodePoint and graphemes, is in both and equal; scripts element by element. */
export function fingerprintsMatch(a: Fingerprint, b: Fingerprint): boolean {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)] as (keyof Fingerprint)[]);
  return [...keys].every((key) => NOT_COMPARED.has(key) || (key in a && key in b && sameValue(a[key], b[key])));
}
