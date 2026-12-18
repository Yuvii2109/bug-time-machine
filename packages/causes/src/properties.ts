import type { CauseRow, PropertyId } from '@btm/shared';

export function propertiesOf(value: string): PropertyId[] {
  void value;
  throw new Error('not implemented');
}

export function rowOutcome(
  row: Pick<CauseRow, 'runs' | 'failed' | 'passed' | 'differentFailure' | 'inconclusive'>,
): CauseRow['outcome'] {
  void row;
  throw new Error('not implemented');
}
