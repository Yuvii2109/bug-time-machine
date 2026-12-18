import type { Capsule, CauseRow, PropertyRule } from '@btm/shared';

export const PROPERTY_PHRASES: Record<string, {
  label: string;
  present?: string;
  adjective?: string;
  withPhrase?: string;
}> = {
  capital: {
    label: 'capitals',
    present: 'a capital letter in the <field>',
    adjective: 'all-lowercase',
  },
  'edge-space': {
    label: 'edge spaces',
    present: 'a space at either end',
    withPhrase: 'with no edge spaces',
  },
  nfd: {
    label: 'accent form',
    present: 'decomposed accents (NFD)',
    withPhrase: 'with composed accents',
  },
  length: { label: 'length' },
  domain: { label: 'domain' },
  'plus-tag': { label: '+tag' },
  digits: { label: 'digits' },
};

export function rowNote(
  row: CauseRow,
  rules: readonly PropertyRule[],
  rows: readonly CauseRow[],
): string {
  throw new Error('not implemented');
}

export function headline(
  rules: readonly PropertyRule[],
  rows: readonly CauseRow[],
  fieldWord: string,
  namesPerFlip: number,
): string[] {
  throw new Error('not implemented');
}

export function linkDiff(capsule: Capsule, field: string): string | null {
  throw new Error('not implemented');
}

export function probeLine(capsule: Capsule): string | null {
  throw new Error('not implemented');
}

export function notTested(rows: readonly CauseRow[], notRun: readonly string[]): string[] {
  throw new Error('not implemented');
}
