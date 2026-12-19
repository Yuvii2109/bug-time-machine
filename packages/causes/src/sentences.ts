import type { Capsule, CauseRow, ClockFinding, HonestCard, Outcome, PropertyId, PropertyRule } from '@btm/shared';
import { splitPrefix } from '@btm/replay';
import { zoneLabelOf } from './flips/clock.ts';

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
  // A-T16b rule 5 (internal choice): number properties have no adjective.
  'group-separator': {
    label: 'group separators',
    present: 'a group separator in the <field>',
    withPhrase: 'with no group separators',
  },
  'rupee-prefix': {
    label: '₹ prefix',
    present: 'a ₹ prefix',
    withPhrase: 'with no ₹ prefix',
  },
  decimals: {
    label: 'decimals',
    present: 'decimals in the <field>',
    withPhrase: 'with no decimals',
  },
  // A-T21 rule 8 (internal choice): no adjective.
  'above-latin1': {
    label: 'characters above U+00FF',
    present: 'a character above U+00FF',
    withPhrase: 'with every character at or below U+00FF',
  },
};

// A-T20 rule 9 (internal choice): the phrases of a `missing:<a>` property are computed, because
// attribute names are not known in advance. It has no adjective.
export function phrasesOf(property: PropertyId): (typeof PROPERTY_PHRASES)[string] | undefined {
  const known = PROPERTY_PHRASES[property];
  if (known !== undefined || !property.startsWith('missing:')) return known;
  const attribute = property.slice('missing:'.length);
  return {
    label: `removing ${attribute}`,
    present: `no ${attribute} attribute on the stored row`,
    withPhrase: `with ${attribute} on the stored row`,
  };
}

export function rowNote(
  row: CauseRow,
  rules: readonly PropertyRule[],
  rows: readonly CauseRow[],
): string {
  if (row.outcome === 'n/a') return row.note;

  const asReported = rows.find((candidate) => candidate.group === 'as-reported');
  // A-T16b rule 6: a number row is treated like a shape row; so is a state row (A-T20 rule 10)
  // and a script row (A-T21 rule 9).
  const shapeLike = row.group === 'shape' || row.group === 'number' || row.group === 'state' || row.group === 'script';
  if (shapeLike && row.outcome === 'passes' && asReported?.outcome === 'fails') {
    return 'fixes it';
  }

  const hasAlsoFails = row.properties.some((property) =>
    rules.some((rule) => rule.property === property && rule.kind === 'also-fails'),
  );
  const hasPrimary = row.properties.some((property) =>
    rules.some((rule) => rule.property === property && rule.kind === 'primary'),
  );
  if (row.outcome === 'fails' && hasAlsoFails && !hasPrimary) return 'also breaks it';

  if (
    (row.group === 'identity' || row.group === 'state' || row.group === 'script')
    && row.properties.some((property) =>
      rules.some((rule) => rule.property === property && rule.kind === 'no-effect'),
    )
  ) {
    return 'no effect';
  }
  return '';
}

export function headline(
  rules: readonly PropertyRule[],
  rows: readonly CauseRow[],
  fieldWord: string,
  namesPerFlip: number,
): string[] {
  const headlineRules = rules.filter(
    (rule) => rule.kind === 'primary' || rule.kind === 'also-fails',
  );
  const lines: string[] = [];

  if (headlineRules.length === 0) {
    lines.push('No single change we tried explains every failure.');
  } else {
    for (const [index, rule] of headlineRules.entries()) {
      const phrase = phrasesOf(rule.property)?.present;
      if (phrase === undefined) continue;
      const present = phrase.replace('<field>', fieldWord);
      if (index === 0) {
        const k = rows.filter(
          (row) => row.properties.includes(rule.property) && row.failed + row.passed > 0,
        ).length;
        lines.push(
          `Every replay with ${present} failed (${k} kinds of change × ${namesPerFlip} names = ${rule.presentFails}/${rule.presentFails}).`,
        );
      } else {
        lines.push(`Every replay with ${present} failed (${rule.presentFails}/${rule.presentFails}).`);
      }
    }

    const headlineProperties = new Set(headlineRules.map((rule) => rule.property));
    const passRows = rows.filter(
      (row) => row.failed + row.passed > 0
        && row.properties.every((property) => !headlineProperties.has(property)),
    );
    const passRuns = passRows.reduce((total, row) => total + row.failed + row.passed, 0);
    if (passRuns > 0 && passRows.every((row) => row.failed === 0)) {
      const adjectives = headlineRules
        .map((rule) => phrasesOf(rule.property)?.adjective ?? '')
        .filter((value) => value !== '')
        .join(' ');
      const withPhrases = headlineRules
        .map((rule) => phrasesOf(rule.property)?.withPhrase ?? '')
        .filter((value) => value !== '')
        .join(' and ');
      const adjectivePart = adjectives === '' ? '' : `${adjectives} `;
      const withPart = withPhrases === '' ? '' : ` ${withPhrases}`;
      lines.push(`Every ${adjectivePart}replay${withPart} passed (${passRuns}/${passRuns}).`);
    }
  }

  const noEffect = rules
    .filter((rule) => rule.kind === 'no-effect')
    .map((rule) => rule.label);
  if (noEffect.length > 0) {
    const labels = noEffect.length === 1
      ? noEffect[0]
      : noEffect.length === 2
        ? `${noEffect[0]} and ${noEffect[1]}`
        : `${noEffect.slice(0, -1).join(', ')} and ${noEffect[noEffect.length - 1]}`;
    if (labels !== undefined && labels.length > 0) {
      lines.push(`${labels[0]?.toUpperCase() ?? ''}${labels.slice(1)} made no difference.`);
    }
  }
  // Internal choice (Sachin's; not in CONTRACTS, A-T20 rule 11): the conclusion of plan §6.3 #4.
  if (headlineRules.some((rule) => rule.property.startsWith('missing:'))) {
    lines.push('The cause came from stored data, not the request.');
  }
  // Internal choice (Sachin's; not in CONTRACTS, A-T21 rule 10): the headline of plan §6.3 #5.
  const latin1Row = rows.find((row) => row.flip === 'script-latin1');
  if (headlineRules.some((rule) => rule.property === 'above-latin1') && latin1Row?.outcome === 'passes') {
    lines.push('Not English vs non-English. The cut-off is U+00FF.');
  }
  return lines;
}

export function linkDiff(capsule: Capsule, field: string): string | null {
  const standIn = capsule.standIns.find((candidate) =>
    candidate.copies.some((copy) => copy.path === field),
  );
  if (standIn === undefined) return null;
  const stored = standIn.copies.find((copy) => copy.role === 'stored');
  const input = standIn.copies.find((copy) => copy.path === field);
  if (stored === undefined || input === undefined) return null;

  const storedRest = splitPrefix(stored.value).rest;
  const inputRest = splitPrefix(input.value).rest;
  if (storedRest === inputRest) return null;

  const storedPrefix = splitPrefix(stored.value).prefix;
  const storedBy = capsule.labels.storedBy[storedPrefix] ?? 'the database';
  return `${storedBy} stored the ${field.split('.').at(-1) ?? field} ${casingOf(storedRest)}; `
    + `${capsule.labels.route} looked it up ${casingOf(inputRest)}.`;
}

export function probeLine(capsule: Capsule): string | null {
  if (capsule.probes.length === 0) return null;
  const firstProbe = capsule.probes[0];
  if (firstProbe === undefined) return null;
  const firstCall = capsule.dbTape[firstProbe.ofCall];
  const asTyped = firstCall?.outcome.kind === 'found' ? 'found' : 'not found';
  const spellings = [`as typed (${asTyped})`];
  for (const probe of capsule.probes) {
    const label = {
      lower: 'lowercase',
      trim: 'trimmed',
      nfc: 'NFC',
      canonical: 'lowercase and trimmed',
    }[probe.operator];
    spellings.push(`${label} (${probe.found ? 'found' : 'not found'})`);
  }
  return `At crash time we checked ${1 + capsule.probes.length} spellings: ${spellings.join(', ')}.`;
}

export function notTested(rows: readonly CauseRow[], notRun: readonly string[]): string[] {
  return [
    ...rows
      .filter((row) => row.outcome === 'n/a')
      .map((row) => `${row.label}: ${row.note}`),
    ...notRun,
    'Combinations of two changes, except lowercase plus a space at one end.',
  ];
}

export function honestCard(
  capsule: Capsule,
  field: string,
  rows: readonly CauseRow[],
  namesPerFlip: number,
): HonestCard {
  // Internal choice (A-T15 rule 1): 'value' when the request had no analysable input.
  const fieldWord = field === '' ? 'value' : field.split('.').at(-1) ?? field;
  const scene = capsule.sceneFacts[field];
  const noFlipChanges = rows.every((row) => row.runs === 0 || row.failed === 0);
  const subject = scene?.matchedAppValueList === true ? `${fieldWord} domain` : fieldWord;
  const factSources = [
    ['public webmail', scene?.domainIsPublicWebmail],
    ['reserved/test domain', scene?.domainIsReservedOrTest],
    ['matched a value list the app registered', scene?.matchedAppValueList],
  ] as const;
  const facts: HonestCard['facts'] = [];
  for (const [label, known] of factSources) {
    if (known !== undefined) facts.push({ label, value: known ? 'yes' : 'no' });
  }
  return {
    title: `Not reproduced with stand-ins (0/${namesPerFlip}).${noFlipChanges ? ' No flip changes anything.' : ''}`,
    lines: [
      `A value-based rule is likely. Checking it needs the real ${subject}, which we never stored.`,
      'Kept: length, capitals, dots, script. Not kept: the actual domain.',
    ],
    facts,
    kept: ['length', 'capitals', 'dots', 'script'],
    notKept: ['the actual domain'],
    nextStep: 'Next step: check value-based rules on this path (blocklists, allowlists).',
  };
}

// Internal choice (Sachin's; not in CONTRACTS, A-T19 rule 6): the headline of a report with a clock finding.
export function clockHeadline(finding: ClockFinding, rows: readonly CauseRow[]): string[] {
  const zoneLabel = zoneLabelOf(finding.zone);
  const wrongAt = hourRanges(finding, (outcome) => outcome === 'same-failure' || outcome === 'different-failure');
  const rightAt = hourRanges(finding, (outcome) => outcome === 'pass');
  const lines = [`Hourly sweep in ${zoneLabel}: wrong at ${wrongAt}, right at ${rightAt}.`];
  for (const boundary of finding.boundaries) {
    lines.push(`Fails at ${boundary.failsAt} and passes at ${boundary.passesAt} ${zoneLabel} (${boundary.note}).`);
  }

  const asReported = rows.find((row) => row.flip === 'as-reported');
  const tzRows = rows.filter((row) => row.flip === 'tz');
  const reportedSide = asReported === undefined ? null : sideOf(asReported);
  if (reportedSide !== null && tzRows.length === 2 && tzRows.every((row) => sideOf(row) === reportedSide)) {
    lines.push('Server time zone made no difference.');
  }
  if (finding.boundaries.some((boundary) => boundary.note.endsWith('= 00:00 UTC'))) {
    lines.push(`The date changes at 00:00 UTC instead of midnight ${zoneLabel}.`);
  }
  return lines;
}

// Consecutive hours as `HH:00–HH:00` (en dash), joined by `, `; `no hour` when none match.
function hourRanges(finding: ClockFinding, matches: (outcome: Outcome) => boolean): string {
  const ranges: string[] = [];
  let first: string | null = null;
  let last = '';
  for (const hour of finding.hours) {
    if (matches(hour.outcome)) {
      first ??= hour.at;
      last = hour.at;
      continue;
    }
    if (first !== null) ranges.push(first === last ? first : `${first}–${last}`);
    first = null;
  }
  if (first !== null) ranges.push(first === last ? first : `${first}–${last}`);
  return ranges.length === 0 ? 'no hour' : ranges.join(', ');
}

// Wrong when every run failed (same or different failure); right when every run passed.
function sideOf(row: CauseRow): 'wrong' | 'right' | null {
  if (row.runs === 0) return null;
  if (row.failed + row.differentFailure === row.runs) return 'wrong';
  if (row.passed === row.runs) return 'right';
  return null;
}

function casingOf(value: string): string {
  const capitals = [...value].filter((character) => /\p{Lu}/u.test(character)).length;
  const hasLowercase = /\p{Ll}/u.test(value);
  if (capitals === 0) return 'in lowercase';
  if (!hasLowercase) return 'in uppercase';
  return `with ${capitals} capital${capitals === 1 ? '' : 's'}`;
}
