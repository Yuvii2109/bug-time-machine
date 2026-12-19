import { CONTROL_RUNS, ENGINE_BUDGET_MS, NAMES_PER_FLIP, SOCIETY_TZ_DEFAULT, VERDICT_TEXT } from '@btm/shared';
import { buildVariants } from './variants.ts';
import { rowOutcome } from './properties.ts';
import { EMAIL_SHAPE_FLIPS } from './flips/email-shape.ts';
import { clockFinding } from './flips/clock.ts';
import { classify, runVariant } from './runner.ts';
import { computeRules } from './rules.ts';
import { clockHeadline, headline, honestCard, linkDiff, notTested, probeLine, rowNote } from './sentences.ts';
import type {
  Capsule,
  CauseRow,
  CauseReport,
  ClockFinding,
  ReplayOutcome,
  ReplayTarget,
  Verdict,
} from '@btm/shared';
import type { Variant } from './variants.ts';

export interface AnalyzeOptions {
  analyzerSha: string;
  nowIso: () => string;
  budgetMs?: number;
  zone?: string;
}

export async function analyze(
  capsule: Capsule,
  target: ReplayTarget,
  options: AnalyzeOptions,
): Promise<CauseReport> {
  const start = performance.now();
  const field = pickField(capsule);
  const controls: ReplayOutcome[] = [];
  for (let index = 0; index < CONTROL_RUNS; index += 1) {
    controls.push(await runVariant(target, capsule));
  }

  const classified = controls.map((outcome) => classify(outcome, capsule.signature));
  const sameFailure = classified.filter((outcome) => outcome === 'same-failure').length;
  const verdict = verdictOf(capsule, options.analyzerSha, controls, sameFailure);
  const control = { runs: CONTROL_RUNS, sameFailure, signature: capsule.signature };
  if (verdict === 'reproduced' || verdict === 'needs-real-value') {
    return reportWithVariants(capsule, target, options, start, field, control, verdict);
  }
  const createdAt = options.nowIso();

  return {
    v: 1,
    traceId: capsule.traceId,
    spanId: capsule.spanId,
    field,
    verdict,
    verdictText: VERDICT_TEXT[verdict],
    createdAt,
    sha: {
      capsule: capsule.gitSha,
      analyzer: options.analyzerSha,
      same: capsule.gitSha === options.analyzerSha,
    },
    control,
    namesPerFlip: NAMES_PER_FLIP,
    totalReplays: CONTROL_RUNS,
    rows: [],
    rules: [],
    headline: [],
    sentence: '',
    linkDiff: linkDiff(capsule, field),
    probeLine: probeLine(capsule),
    notTested: [],
    clock: null,
    honest: null,
    wording: null,
    ms: Math.round(performance.now() - start),
  };
}

async function reportWithVariants(
  capsule: Capsule,
  target: ReplayTarget,
  options: AnalyzeOptions,
  start: number,
  field: string,
  control: CauseReport['control'],
  verdict: Verdict,
): Promise<CauseReport> {
  const budget = options.budgetMs ?? ENGINE_BUDGET_MS;
  // A-T19 rule 1: only a capsule with an expectation and no email or number field gets the clock sweep.
  const clockGate = capsule.expectation !== null && field === '';
  const variants = clockGate
    ? [...buildVariants(capsule, field), ...tzVariants(capsule)]
    : buildVariants(capsule, field);
  const rows = new Map<string, CauseRow>();
  const notRun: string[] = [];
  let executed = 0;
  let budgetExceeded = false;

  for (const variant of variants) {
    const key = rowKey(variant);
    if (!variant.applicable) {
      rows.set(key, {
        flip: variant.flip,
        label: variant.label,
        group: variant.group,
        casing: variant.casing,
        param: variant.param,
        runs: 0,
        failed: 0,
        passed: 0,
        differentFailure: 0,
        inconclusive: 0,
        outcome: 'n/a',
        note: naNoteOf(variant.flip),
        properties: variant.properties,
      });
      continue;
    }

    if (budgetExceeded || performance.now() - start > budget) {
      budgetExceeded = true;
      // One line per row that never ran (A-T04b rule 8.5), not one per skipped name.
      const line = `${variant.label}: not run (time budget)`;
      if (!rows.has(key) && !notRun.includes(line)) notRun.push(line);
      continue;
    }

    let outcome: ReplayOutcome;
    try {
      outcome = await runVariant(target, variant.capsule);
    } catch {
      outcome = { kind: 'unsupported', op: 'replay', ms: 0 };
    }
    executed += 1;
    const row = rows.get(key) ?? {
      flip: variant.flip,
      label: variant.label,
      group: variant.group,
      casing: variant.casing,
      param: variant.param,
      runs: 0,
      failed: 0,
      passed: 0,
      differentFailure: 0,
      inconclusive: 0,
      outcome: 'mixed',
      note: '',
      properties: variant.properties,
    };
    row.runs += 1;
    const classification = classify(outcome, capsule.signature);
    if (classification === 'same-failure') row.failed += 1;
    else if (classification === 'pass') row.passed += 1;
    else if (classification === 'different-failure') row.differentFailure += 1;
    else row.inconclusive += 1;
    row.outcome = rowOutcome(row);
    rows.set(key, row);
  }

  // The sweep's runs count in totalReplays: a copy of the target counts each call of the app.
  let clock: ClockFinding | null = null;
  let clockRuns = 0;
  if (clockGate) {
    const zone = options.zone !== undefined && options.zone !== '' ? options.zone : SOCIETY_TZ_DEFAULT;
    const counted: ReplayTarget = {
      ...target,
      app: (event) => {
        clockRuns += 1;
        return target.app(event);
      },
    };
    clock = await clockFinding(counted, capsule, zone);
  }

  const createdAt = options.nowIso();
  const orderedRows = [...rows.values()];
  const rules = computeRules(orderedRows);
  const notedRows = orderedRows.map((row) => ({
    ...row,
    note: rowNote(row, rules, orderedRows),
  }));
  // A-T19 rule 6: with a clock finding, the clock headline replaces the property headline.
  const headlineLines = clock === null
    ? headline(rules, notedRows, field.split('.').at(-1) ?? field, NAMES_PER_FLIP)
    : clockHeadline(clock, notedRows);
  return {
    v: 1,
    traceId: capsule.traceId,
    spanId: capsule.spanId,
    field,
    verdict,
    verdictText: VERDICT_TEXT[verdict],
    createdAt,
    sha: {
      capsule: capsule.gitSha,
      analyzer: options.analyzerSha,
      same: capsule.gitSha === options.analyzerSha,
    },
    control,
    namesPerFlip: NAMES_PER_FLIP,
    totalReplays: CONTROL_RUNS + executed + clockRuns,
    rows: notedRows,
    rules,
    headline: headlineLines,
    sentence: headlineLines.join(' '),
    linkDiff: linkDiff(capsule, field),
    probeLine: probeLine(capsule),
    notTested: notTested(notedRows, notRun),
    clock,
    // Internal choice (A-T19 rule 6): no honest card when the report has a clock finding.
    honest: verdict === 'needs-real-value' && clock === null
      ? honestCard(capsule, field, notedRows, NAMES_PER_FLIP)
      : null,
    wording: null,
    ms: Math.round(performance.now() - start),
  };
}

export function pickField(capsule: Capsule): string {
  for (const standIn of capsule.standIns) {
    if (standIn.kind !== 'email') continue;
    const input = standIn.copies.find((copy) => copy.role === 'input');
    if (input !== undefined) return input.path;
  }
  // A-T16b rule 3: else the first fingerprinted field of kind number-like (an amount).
  for (const [path, fingerprint] of Object.entries(capsule.fingerprints)) {
    if (fingerprint.kind === 'number-like') return path;
  }
  return '';
}

function verdictOf(
  capsule: Capsule,
  analyzerSha: string,
  controls: readonly ReplayOutcome[],
  sameFailure: number,
): Verdict {
  if (sameFailure === CONTROL_RUNS) return 'reproduced';
  if (capsule.gitSha !== analyzerSha) return 'code-changed';
  if (controls.some((outcome) => outcome.kind === 'unsupported')) return 'unsupported-db-op';
  if (controls.some((outcome) => outcome.kind === 'unknown-key')) return 'inconclusive-unknown-key';
  if (controls.some((outcome, index) => index > 0 && !sameOutcome(outcome, controls[0]))) return 'flaky';
  return 'needs-real-value';
}

function sameOutcome(left: ReplayOutcome, right: ReplayOutcome | undefined): boolean {
  if (right === undefined || left.kind !== right.kind) return false;
  if (left.kind === 'failure' && right.kind === 'failure') {
    return left.signature === right.signature && left.statusCode === right.statusCode;
  }
  if (left.kind === 'pass' && right.kind === 'pass') {
    return left.statusCode === right.statusCode;
  }
  return true;
}

// A-T19 rule 5: one run each of the capsule itself (no refake) at the recorded instant, ':UTC' first.
function tzVariants(capsule: Capsule): Variant[] {
  return [':UTC', SOCIETY_TZ_DEFAULT].map((tz): Variant => {
    const copy = structuredClone(capsule);
    copy.instant.tz = tz;
    return {
      flip: 'tz',
      group: 'tz',
      label: `Server TZ ${tz}`,
      casing: null,
      param: tz,
      name: 1,
      applicable: true,
      capsule: copy,
      properties: [],
    };
  });
}

function rowKey(variant: Variant): string {
  return `${variant.flip}\u0000${variant.casing ?? ''}\u0000${variant.param ?? ''}`;
}

function naNoteOf(flip: Variant['flip']): string {
  return EMAIL_SHAPE_FLIPS.find((candidate) => candidate.id === flip)?.naNote ?? '';
}
