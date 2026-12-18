import type { FlipId } from '@btm/shared';

export interface ShapeFlip {
  id: FlipId;
  label: string;
  showWhenNa: boolean;
  naNote: string;
  apply: (value: string) => string;
}

const lower = (value: string): string => value.toLowerCase();
const upper = (value: string): string => value.toUpperCase();

function firstCapitalOnly(value: string): string {
  const lowered = value.toLowerCase();
  return lowered.replace(/\p{L}/u, (letter) => letter.toUpperCase());
}

function domainCapitalsOnly(value: string): string {
  const lowered = value.toLowerCase();
  const at = lowered.lastIndexOf('@');
  if (at < 0) return lowered;
  const domain = lowered.slice(at + 1).replace(/\p{L}/u, (letter) => letter.toUpperCase());
  return `${lowered.slice(0, at + 1)}${domain}`;
}

export const EMAIL_SHAPE_FLIPS: readonly ShapeFlip[] = [
  { id: 'lower', label: 'All lowercase', showWhenNa: false, naNote: '', apply: lower },
  { id: 'upper', label: 'ALL UPPERCASE', showWhenNa: false, naNote: '', apply: upper },
  { id: 'first-capital-only', label: 'Capital on first letter only', showWhenNa: false, naNote: '', apply: firstCapitalOnly },
  { id: 'domain-capitals-only', label: 'Capital in domain only', showWhenNa: false, naNote: '', apply: domainCapitalsOnly },
  { id: 'lower-trailing-space', label: 'Lowercase + trailing space', showWhenNa: false, naNote: '', apply: (value) => `${lower(value)} ` },
  { id: 'lower-leading-space', label: 'Lowercase + leading space', showWhenNa: false, naNote: '', apply: (value) => ` ${lower(value)}` },
  { id: 'trim', label: 'Without edge spaces', showWhenNa: false, naNote: '', apply: (value) => value.trim() },
  { id: 'to-nfd', label: 'Decomposed accents (NFD)', showWhenNa: true, naNote: 'no accents in this value', apply: (value) => value.normalize('NFD') },
  { id: 'to-nfc', label: 'Composed accents (NFC)', showWhenNa: false, naNote: '', apply: (value) => value.normalize('NFC') },
];
