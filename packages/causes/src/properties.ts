import type { CauseRow, PropertyId } from '@btm/shared';

export function propertiesOf(value: string): PropertyId[] {
  const properties: PropertyId[] = [];
  if (/\p{Lu}/u.test(value)) properties.push('capital');
  if (/^\s|\s$/u.test(value)) properties.push('edge-space');

  if (value.normalize('NFC') !== value) properties.push('nfd');

  return properties;
}

export function rowOutcome(
  row: Pick<CauseRow, 'runs'> & Partial<Pick<CauseRow, 'failed' | 'passed' | 'differentFailure' | 'inconclusive'>>,
): CauseRow['outcome'] {
  const failed = row.failed ?? 0;
  const passed = row.passed ?? 0;
  const differentFailure = row.differentFailure ?? 0;
  const inconclusive = row.inconclusive ?? 0;
  if (row.runs === 0) return 'n/a';
  if (failed === row.runs) return 'fails';
  if (passed === row.runs) return 'passes';
  if (differentFailure === row.runs) return 'fails-differently';
  if (inconclusive === row.runs) return 'inconclusive';
  return 'mixed';
}
