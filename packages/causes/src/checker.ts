import type { BedrockInput } from '@btm/shared';
import { WORDING_MAX_CHARS } from '@btm/shared';

const BANNED_WORDS = [
  'proven',
  'prove',
  'proves',
  'proof',
  'whenever',
  'guarantee',
  'guaranteed',
  'guarantees',
  'anonymous',
  'definitely',
  'certainly',
  'root cause',
  'buggy line',
] as const;

const PROPERTY_WORDS = [
  'capital',
  'capitals',
  'uppercase',
  'lowercase',
  'space',
  'spaces',
  'accent',
  'accents',
  'length',
  'longer',
  'shorter',
  'domain',
  'domains',
  'tag',
  'digit',
  'digits',
  'comma',
  'commas',
  'script',
  'hindi',
  'devanagari',
  'timezone',
  'midnight',
] as const;

function wholeWord(word: string, text: string): boolean {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`\\b${escaped}\\b`, 'i').test(text);
}

function tableText(input: BedrockInput): string {
  return [
    ...input.headline,
    input.linkDiff ?? '',
    ...input.rows.flatMap((row) => [row.change, row.note]),
  ].join(' ').toLowerCase();
}

function propertyInTable(word: string, text: string): boolean {
  if (wholeWord(word, text)) return true;
  if (word.endsWith('s')) return wholeWord(word.slice(0, -1), text);
  return wholeWord(`${word}s`, text);
}

export function checkWording(
  reply: string | null,
  input: BedrockInput,
): { accepted: boolean; rejectedBecause: string | null } {
  if (reply === null || reply.trim() === '') {
    return { accepted: false, rejectedBecause: 'empty reply' };
  }
  if ([...reply].length > WORDING_MAX_CHARS) {
    return { accepted: false, rejectedBecause: 'longer than 600 characters' };
  }

  for (const word of BANNED_WORDS) {
    if (wholeWord(word, reply)) {
      return { accepted: false, rejectedBecause: `word '${word}' is not allowed` };
    }
  }

  const tableNumbers = new Set((JSON.stringify(input).match(/\d+/g) ?? []));
  for (const number of reply.match(/\d+/g) ?? []) {
    if (!tableNumbers.has(number)) {
      return { accepted: false, rejectedBecause: `number ${number} is not in the table` };
    }
  }

  const properties = PROPERTY_WORDS.flatMap((word) => {
    const index = reply.toLowerCase().search(new RegExp(`\\b${word}\\b`));
    return index === -1 ? [] : [{ word, index }];
  }).sort((left, right) => left.index - right.index);
  const text = tableText(input);
  for (const { word } of properties) {
    if (!propertyInTable(word, text)) {
      return { accepted: false, rejectedBecause: `property word '${word}' is not in the table` };
    }
  }

  return { accepted: true, rejectedBecause: null };
}
