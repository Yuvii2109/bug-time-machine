// A-T17 rule 1: the pools. A letter is replaced by a letter of its own pool, so the
// script, the case mapping and the NFD length of every letter stay the same.
// 'ß' and 'ÿ' are in no pool: their capitals ('SS', U+0178) change the length or leave Latin-1.
const ASCII_LETTERS = 'abcdefghijklmnopqrstuvwxyz';
const LATIN1_DECOMPOSABLE = 'àáâãäåçèéêëìíîïñòóôõöùúûüý';
const LATIN1_OTHER = 'æðøþ';
const DEVANAGARI_CONSONANTS = codePointRange(0x0915, 0x0939, [0x0929, 0x0931, 0x0934]);
const DEVANAGARI_VOWELS = codePointRange(0x0905, 0x0914, []);
const TAMIL_CONSONANTS = fromCodePoints([
  0x0b95, 0x0b99, 0x0b9a, 0x0b9c, 0x0b9e, 0x0b9f, 0x0ba3, 0x0ba4, 0x0ba8, 0x0ba9, 0x0baa, 0x0bae,
  0x0baf, 0x0bb0, 0x0bb1, 0x0bb2, 0x0bb3, 0x0bb4, 0x0bb5, 0x0bb6, 0x0bb7, 0x0bb8, 0x0bb9,
]);
const TAMIL_VOWELS = fromCodePoints([
  0x0b85, 0x0b86, 0x0b87, 0x0b88, 0x0b89, 0x0b8a, 0x0b8e, 0x0b8f, 0x0b90, 0x0b92, 0x0b93,
]);

const POOLS: readonly (readonly string[])[] = [
  [...ASCII_LETTERS],
  [...LATIN1_DECOMPOSABLE],
  [...LATIN1_OTHER],
  DEVANAGARI_CONSONANTS,
  DEVANAGARI_VOWELS,
  TAMIL_CONSONANTS,
  TAMIL_VOWELS,
];

const POOL_OF: ReadonlyMap<string, readonly string[]> = new Map(
  POOLS.flatMap((pool) => pool.map((letter) => [letter, pool] as const)),
);

// A-T17 rule 2. `canonicalValue` is already lowercase, trimmed and NFC. Code point k uses bytes[k].
// null = a letter (or a non-ASCII digit) that no pool can stand in for; the value stays [DROPPED].
export function textStandIn(canonicalValue: string, bytes: Uint8Array): string | null {
  const points = [...canonicalValue];
  const keptDigits = mobilePrefixDigits(points);
  let result = '';
  for (let k = 0; k < points.length; k += 1) {
    const point = points[k] ?? '';
    const byte = bytes[k] ?? 0;
    const pool = POOL_OF.get(point);
    if (pool !== undefined) {
      const letter = pool[byte % pool.length];
      if (letter === undefined) {
        return null;
      }
      result += letter;
    } else if (/^[0-9]$/u.test(point)) {
      result += point === '0' || keptDigits.has(k) ? point : String(1 + (byte % 9));
    } else if (/\p{L}|\p{N}/u.test(point)) {
      return null;
    } else {
      // Marks (matras, virama, accents), spaces, punctuation and symbols are kept.
      result += point;
    }
  }
  return result;
}

// The '9' and '1' of a leading '+91', and the first digit after it (after an optional space).
function mobilePrefixDigits(points: string[]): Set<number> {
  const kept = new Set<number>();
  if (points.slice(0, 3).join('') !== '+91') {
    return kept;
  }
  kept.add(1);
  kept.add(2);
  const next = isSpace(points[3] ?? '') ? 4 : 3;
  if (/^[0-9]$/u.test(points[next] ?? '')) {
    kept.add(next);
  }
  return kept;
}

function isSpace(character: string): boolean {
  return character !== '\uFEFF' && /^\s$/u.test(character);
}

function codePointRange(first: number, last: number, skip: number[]): string[] {
  const points: number[] = [];
  for (let point = first; point <= last; point += 1) {
    if (!skip.includes(point)) {
      points.push(point);
    }
  }
  return fromCodePoints(points);
}

function fromCodePoints(points: number[]): string[] {
  return points.map((point) => String.fromCodePoint(point));
}
