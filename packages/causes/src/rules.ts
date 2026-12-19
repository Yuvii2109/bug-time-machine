import type { CauseRow, PropertyRule } from '@btm/shared';
import { phrasesOf } from './sentences.ts';

const PROPERTY_ORDER = ['capital', 'edge-space', 'nfd', 'length', 'domain', 'plus-tag', 'digits'];
const IDENTITY_PROPERTIES = new Set(['length', 'domain', 'plus-tag', 'digits']);

export function computeRules(rows: readonly CauseRow[]): PropertyRule[] {
  const properties = [...PROPERTY_ORDER];
  for (const row of rows) {
    for (const property of row.properties) {
      if (!properties.includes(property)) properties.push(property);
    }
  }

  return properties.map((property) => {
    let presentRuns = 0;
    let presentFails = 0;
    let absentRuns = 0;
    let absentPasses = 0;
    for (const row of rows) {
      const executedRuns = row.failed + row.passed;
      if (row.properties.includes(property)) {
        presentRuns += executedRuns;
        presentFails += row.failed;
      } else {
        absentRuns += executedRuns;
        absentPasses += row.passed;
      }
    }

    const afwp = presentRuns >= 2 && presentFails === presentRuns;
    const kind = IDENTITY_PROPERTIES.has(property)
      ? identityKind(property, rows)
      : property.startsWith('missing:')
        ? missingKind(property, rows, afwp, presentRuns)
        : shapeKind(property, rows, afwp, presentRuns);
    return {
      property,
      label: phrasesOf(property)?.label ?? property,
      presentRuns,
      presentFails,
      absentRuns,
      absentPasses,
      kind,
    };
  });
}

function shapeKind(
  property: string,
  rows: readonly CauseRow[],
  afwp: boolean,
  presentRuns: number,
): PropertyRule['kind'] {
  if (presentRuns === 0) return 'not-tested';
  if (!afwp) return 'mixed';
  const asReported = rows.find((row) => row.group === 'as-reported');
  return asReported?.properties.includes(property) === true ? 'primary' : 'also-fails';
}

// A-T20 rule 8 (internal choice): a `missing:` property of the as-reported row follows the shape rule.
// One absent there comes only from remove rows: no effect when each of them ends like as-reported.
function missingKind(
  property: string,
  rows: readonly CauseRow[],
  afwp: boolean,
  presentRuns: number,
): PropertyRule['kind'] {
  const asReported = rows.find((row) => row.group === 'as-reported');
  if (asReported === undefined || asReported.properties.includes(property)) {
    return shapeKind(property, rows, afwp, presentRuns);
  }
  if (presentRuns === 0) return 'not-tested';
  const rowsWithProperty = rows.filter((row) => row.properties.includes(property));
  if (rowsWithProperty.every((row) => row.outcome === asReported.outcome)) return 'no-effect';
  return shapeKind(property, rows, afwp, presentRuns);
}

// A-T21 rule 7 (internal choice): script rows with `length` count as identity rows. Their casing is
// null, so their baseline is the as-reported row.
function identityKind(property: string, rows: readonly CauseRow[]): PropertyRule['kind'] {
  const identityRows = rows.filter((row) =>
    (row.group === 'identity' || (row.group === 'script' && row.properties.includes('length'))) && row.runs > 0);
  const rowsWithProperty = identityRows.filter((row) => row.properties.includes(property));
  if (rowsWithProperty.length === 0) return 'not-tested';

  const recorded = rows.find((row) => row.group === 'as-reported');
  const lower = rows.find((row) => row.group === 'shape' && row.flip === 'lower');
  for (const row of rowsWithProperty) {
    const baseline = row.casing === 'lower' ? lower : recorded;
    if (baseline === undefined || row.outcome !== baseline.outcome) return 'mixed';
  }
  return 'no-effect';
}
