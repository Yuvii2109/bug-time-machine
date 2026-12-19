import type { Capsule, FlipId, PropertyId } from '@btm/shared';

export interface ScriptFlip { id: FlipId; label: string; addsLength: boolean; apply: (value: string) => string }   // unchanged result = n/a

// A-T21 rule 1: the pools, each in code point order. Never imported from packages/replay/src.
const ASCII: readonly string[] = [...'abcdefghijklmnopqrstuvwxyz'];
// U+00E0–U+00E5, U+00E7–U+00EF, U+00F1–U+00F6, U+00F9–U+00FD and U+00FF. A script flip never puts
// capitals back, so 'ÿ' (whose capital is U+0178) is safe here.
const LATIN1: readonly string[] = [
  ...codePointRange(0x00e0, 0x00e5, []),
  ...codePointRange(0x00e7, 0x00ef, []),
  ...codePointRange(0x00f1, 0x00f6, []),
  ...codePointRange(0x00f9, 0x00fd, []),
  String.fromCodePoint(0x00ff),
];
const DEVANAGARI: readonly string[] = codePointRange(0x0915, 0x0939, [0x0929, 0x0931, 0x0934]);
const TAMIL: readonly string[] = [
  0x0b95, 0x0b99, 0x0b9a, 0x0b9c, 0x0b9e, 0x0b9f, 0x0ba3, 0x0ba4, 0x0ba8, 0x0ba9, 0x0baa, 0x0bae,
  0x0baf, 0x0bb0, 0x0bb1, 0x0bb2, 0x0bb3, 0x0bb4, 0x0bb5, 0x0bb6, 0x0bb7, 0x0bb8, 0x0bb9,
].map((point) => String.fromCodePoint(point));

// A-T21 rule 2: a letter, or any code point above U+007F, becomes pool[code point % pool size];
// ASCII spaces, digits and punctuation are kept. Same code point count, no randomness.
function mapAll(value: string, pool: readonly string[]): string {
  return [...value].map((character) => {
    const point = character.codePointAt(0) ?? 0;
    if (!/\p{L}/u.test(character) && point <= 0x7f) return character;
    return pool[point % pool.length] ?? character;
  }).join('');
}

function toAscii(value: string): string {
  return mapAll(value, ASCII);
}

// A-T21 rule 3. Internal choice (Sachin's; not in CONTRACTS): Ł, ₹ and the emoji go on the ASCII
// result, so each of those rows tests exactly one character above U+00FF.
export const SCRIPT_FLIPS: readonly ScriptFlip[] = [
  { id: 'script-ascii', label: 'Same length, ASCII', addsLength: false, apply: toAscii },
  { id: 'script-latin1', label: 'Latin-1 accents (é)', addsLength: false, apply: (value) => mapAll(value, LATIN1) },
  { id: 'script-devanagari', label: 'Devanagari', addsLength: false, apply: (value) => mapAll(value, DEVANAGARI) },
  { id: 'script-tamil', label: 'Tamil', addsLength: false, apply: (value) => mapAll(value, TAMIL) },
  {
    id: 'script-latin-ext-a',
    label: 'Latin Extended-A (Ł)',
    addsLength: false,
    apply: (value) => toAscii(value).replace(/\p{L}/u, '\u{141}'),
  },
  { id: 'add-rupee-sign', label: 'With ₹', addsLength: false, apply: (value) => `${toAscii(value)} \u{20b9}` },
  { id: 'add-emoji', label: 'With an emoji', addsLength: false, apply: (value) => `${toAscii(value)} \u{1f642}` },
  { id: 'half-length', label: 'Half length', addsLength: true, apply: firstHalf },
  { id: 'double-length', label: 'Double length', addsLength: true, apply: (value) => value + value },
];

// The first Math.ceil(n / 2) code points, n = the code point count.
function firstHalf(value: string): string {
  const points = [...value];
  return points.slice(0, Math.ceil(points.length / 2)).join('');
}

// A-T21 rule 4: 'above-latin1' when some code point is above U+00FF.
export function scriptPropertiesOf(value: string): PropertyId[] {
  return [...value].some((character) => (character.codePointAt(0) ?? 0) > 0xff) ? ['above-latin1'] : [];
}

// A-T21 rule 5: the stored copies of text stand-ins inside a row a GetItem found, whose value has a
// letter (so a phone number is never picked). The first in default sort order, or null.
export function scriptTarget(capsule: Capsule): string | null {
  const foundPrefixes = [...capsule.dbTape.entries()]
    .filter(([, entry]) => entry.op === 'GetItem' && entry.outcome.kind === 'found')
    .map(([i]) => `dbTape[${i}].outcome.item.`);
  const paths: string[] = [];
  for (const standIn of capsule.standIns) {
    if (standIn.kind !== 'text') continue;
    for (const copy of standIn.copies) {
      if (copy.role !== 'stored' || !/\p{L}/u.test(copy.value)) continue;
      if (foundPrefixes.some((prefix) => copy.path.startsWith(prefix))) paths.push(copy.path);
    }
  }
  // Default sort (code-unit order).
  paths.sort();
  return paths[0] ?? null;
}

function codePointRange(first: number, last: number, skip: readonly number[]): string[] {
  const points: string[] = [];
  for (let point = first; point <= last; point += 1) {
    if (!skip.includes(point)) points.push(String.fromCodePoint(point));
  }
  return points;
}
