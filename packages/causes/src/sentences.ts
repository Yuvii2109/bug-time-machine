import type { Capsule, CauseRow, PropertyRule } from '@btm/shared';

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
