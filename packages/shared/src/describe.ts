import type { Fingerprint, Grouping, Step } from './types.ts';

/** Segment separator: space, U+00B7 middle dot, space (CONTRACTS 3.2.2). */
const SEP = ' · ';

const GROUPING_TEXT: Record<Grouping, string> = {
  indian: 'Indian (lakh) grouping',
  western: 'Western grouping',
  spaces: 'spaces as separators',
  irregular: 'irregular commas',
  none: 'no grouping',
};

const CLASS_TEXT: Record<Fingerprint['codePointClass'], string> = {
  ascii: 'ASCII',
  latin1: 'Latin-1',
  'above-latin1': 'above Latin-1',
};

/** "1 comma" / "N commas": singular only for exactly 1. */
function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? '' : 's'}`;
}

/** Like plural, but 0 reads "no <word>s". */
function pluralOrNo(n: number, word: string): string {
  return n === 0 ? `no ${word}s` : plural(n, word);
}

/** Segment 7 (capitals). */
function capitalsText(fp: Fingerprint): string {
  const n = fp.capitals;
  switch (fp.casePattern) {
    case 'none':
    case 'lower':
      return 'no capitals';
    case 'UPPER':
      return `${plural(n, 'capital')} (all letters)`;
    case 'Title':
      return `${plural(n, 'capital')} (${n === 1 ? 'at word start' : 'at word starts'})`;
    case 'mixed':
      return `${plural(n, 'capital')} (${n === 1 ? 'inside a word' : 'some inside words'})`;
  }
}

/** Segment 13 without the word "script". */
function scriptsText(scripts: readonly string[]): string {
  if (scripts.length === 0) return 'no letters';
  return scripts.length === 1 ? scripts.join('') : `mixed scripts: ${scripts.join(' + ')}`;
}

/** The 17 segments of CONTRACTS 3.2.2, in order; segments that do not apply are false. */
export function describe(fp: Fingerprint): string {
  if (fp.codePoints === 0) return `${fp.kind}${SEP}empty`;
  const email = fp.kind === 'email';
  const numeric = fp.kind === 'number-like';
  const text = fp.kind === 'text';
  const edge = fp.leadingSpaces + fp.trailingSpaces > 0;
  const hex = fp.maxCodePoint.toString(16).toUpperCase().padStart(4, '0');
  const segments = [
    fp.kind, // 1
    plural(fp.graphemes, 'char'), // 2
    fp.codePoints !== fp.graphemes && plural(fp.codePoints, 'code point'), // 3
    numeric && pluralOrNo(fp.commas, 'comma'), // 4
    numeric && fp.grouping !== undefined && GROUPING_TEXT[fp.grouping], // 5
    numeric && fp.dots > 0 && plural(fp.dots, 'dot'), // 6
    (email || (text && fp.casePattern !== 'none')) && capitalsText(fp), // 7
    (email || edge) && (edge ? `edge spaces: ${fp.leadingSpaces} at start, ${fp.trailingSpaces} at end` : 'no edge spaces'), // 8
    email && fp.innerSpaces > 0 && plural(fp.innerSpaces, 'inner space'), // 9
    fp.nbsp > 0 && plural(fp.nbsp, 'non-breaking space'), // 10
    fp.zeroWidth > 0 && plural(fp.zeroWidth, 'zero-width character'), // 11
    fp.normalization === 'NFD' ? 'decomposed accents (NFD)' : fp.normalization === 'neither' && 'mixed normalization', // 12
    !numeric && (email && fp.scripts.length === 1 ? `${scriptsText(fp.scripts)} script` : scriptsText(fp.scripts)), // 13
    (text || fp.maxCodePoint > 0x7f) && `max code point U+${hex} (${CLASS_TEXT[fp.codePointClass]})`, // 14
    email && `shape ${fp.shape}`, // 15
    numeric && fp.numberResult !== undefined && `Number()=${fp.numberResult}`, // 16
    numeric && fp.parseFloatResult !== undefined && `parseFloat()=${fp.parseFloatResult}`, // 17
  ];
  return segments.filter((s) => s !== false).join(SEP);
}

export function describeShort(fp: Fingerprint): string {
  if (fp.codePoints === 0) return `${fp.kind}: empty`;
  let detail: string;
  if (fp.kind === 'number-like') detail = pluralOrNo(fp.commas, 'comma');
  else if (fp.kind === 'text' && fp.casePattern === 'none') detail = scriptsText(fp.scripts);
  else detail = pluralOrNo(fp.capitals, 'capital');
  return `${fp.kind}: ${plural(fp.graphemes, 'char')}${SEP}${detail}`;
}

export function stepText(step: Step): string {
  switch (step.kind) {
    case 'nav':
      return `Opened ${step.route}`;
    case 'click':
      return `Clicked "${step.target.label}" (${step.target.role})`;
    case 'input': {
      let value = '';
      if (step.secret !== null) value = ` (secret: ${step.secret})`;
      else if (step.fp !== null) value = ` (${describeShort(step.fp)})`;
      return `Entered "${step.target.label}"${value}${step.pasted > 0 ? `${SEP}pasted` : ''}`;
    }
    case 'request':
      return `${step.method} ${step.route} → ${step.status === 0 ? 'network error' : step.status} in ${step.ms} ms`;
    case 'flag':
      return `App flagged ${step.code}`;
    case 'report':
      return 'Reported a problem';
  }
}
