import type { Capsule, RawCapture, ValueKind } from '@btm/shared';
import { NAME_PARTS } from './names.ts';
import { standInDomain } from './domains.ts';

export interface FakeOptions {
  key: Uint8Array;
  valueKinds?: Record<string, ValueKind>;
}

export function emailStandIn(canonicalEmail: string, seed: Uint8Array): string {
  const at = canonicalEmail.lastIndexOf('@');
  const local = at < 0 ? canonicalEmail : canonicalEmail.slice(0, at);
  const domain = at < 0 ? '' : canonicalEmail.slice(at + 1);
  let localOutput = '';
  let runIndex = 0;
  let digitIndex = 0;
  let index = 0;

  while (index < local.length) {
    const character = local[index] ?? '';
    if (/\p{L}/u.test(character)) {
      const start = index;
      while (index < local.length && /\p{L}/u.test(local[index] ?? '')) {
        index += 1;
      }
      const run = local.slice(start, index);
      if (run.length >= 3 && run.length <= 8) {
        const entries = NAME_PARTS.filter((part) => part.length === run.length);
        const seedIndex = (seed[2 * runIndex] ?? 0) * 256 + (seed[2 * runIndex + 1] ?? 0);
        let pickedIndex = entries.length === 0 ? 0 : seedIndex % entries.length;
        if (entries[pickedIndex] === run && entries.length > 0) {
          pickedIndex = (pickedIndex + 1) % entries.length;
        }
        localOutput += entries[pickedIndex] ?? run;
      } else {
        for (let characterIndex = 0; characterIndex < run.length; characterIndex += 1) {
          const byte = seed[(2 * runIndex + characterIndex) % 32] ?? 0;
          localOutput += 'abcdefghijklmnopqrstuvwxyz'[byte % 26] ?? 'a';
        }
      }
      runIndex += 1;
      continue;
    }
    if (/[0-9]/u.test(character)) {
      localOutput += String((seed[(20 + digitIndex) % 32] ?? 0) % 10);
      digitIndex += 1;
    } else {
      localOutput += character;
    }
    index += 1;
  }

  return `${localOutput}@${standInDomain([...domain].length, seed)}`;
}

export function fakeCapsule(raw: RawCapture, options: FakeOptions): Capsule {
  void raw;
  void options;
  throw new Error('not implemented');
}
