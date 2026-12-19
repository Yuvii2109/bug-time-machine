import type { CauseReport, CauseRow, HonestCard } from '@btm/shared';
import { COPY } from '../copy.ts';
import { sha7 } from './view.ts';

export interface CauseDisplayRow {
  key: string;
  label: string;
  failed: string;
  note: string;
  strong: boolean;
}

export const IDENTITY_SHORT_LABELS: Readonly<Record<string, string>> = {
  'shorter-local': 'shorter local part',
  'other-domain': 'other domain',
  'plus-tag': '+tag',
  digits: 'digits',
};

export function failedText(row: CauseRow): string {
  if (row.outcome === 'n/a') return 'n/a';
  let text = `${String(row.failed)}/${String(row.runs)}`;
  if (row.differentFailure > 0) text += ` · ${String(row.differentFailure)} failed differently`;
  if (row.inconclusive > 0) text += ` · ${String(row.inconclusive)} inconclusive`;
  return text;
}

function plainDisplayRow(row: CauseRow): CauseDisplayRow {
  return {
    key: `${row.flip}:${row.casing ?? ''}:${row.param ?? ''}`,
    label: row.label,
    failed: failedText(row),
    note: row.note,
    strong: row.note === 'fixes it',
  };
}

export function causeRowsForDisplay(rows: readonly CauseRow[]): CauseDisplayRow[] {
  const identityRows = rows.filter((r) => r.group === 'identity');
  const groupIdentity = identityRows.length > 0 && identityRows.every((r) => r.note === 'no effect');

  const ordered: { display: CauseDisplayRow; isNa: boolean }[] = [];
  let groupedInserted = false;

  for (const row of rows) {
    if (groupIdentity && row.group === 'identity') {
      if (!groupedInserted) {
        groupedInserted = true;
        const shortLabels: string[] = [];
        for (const idRow of identityRows) {
          const short = IDENTITY_SHORT_LABELS[idRow.flip] ?? idRow.flip;
          if (!shortLabels.includes(short)) shortLabels.push(short);
        }
        const joined = shortLabels.join(' / ');
        const capitalized = joined.length > 0 ? `${joined.charAt(0).toUpperCase()}${joined.slice(1)}` : joined;
        ordered.push({
          display: {
            key: 'identity-group',
            label: `${capitalized} (both linked copies, each casing)`,
            failed: COPY.groupedFailed,
            note: 'no effect',
            strong: false,
          },
          isNa: false,
        });
      }
      continue;
    }
    ordered.push({ display: plainDisplayRow(row), isNa: row.outcome === 'n/a' });
  }

  return [
    ...ordered.filter((item) => !item.isNa).map((item) => item.display),
    ...ordered.filter((item) => item.isNa).map((item) => item.display),
  ];
}

export function failedHeader(namesPerFlip: number): string {
  return namesPerFlip === 1
    ? 'Failed (1 stand-in name each)'
    : `Failed (${String(namesPerFlip)} stand-in names each)`;
}

export function controlLine(report: CauseReport): string {
  return `Control: ${String(report.control.sameFailure)}/${String(report.control.runs)} same failure, ${report.control.signature}`;
}

export function shaNote(report: CauseReport): string | null {
  if (report.sha.same) return null;
  return `Captured at commit ${sha7(report.sha.capsule)}; analysed at commit ${sha7(report.sha.analyzer)}.`;
}

export function replaysLine(report: CauseReport): string {
  if (report.totalReplays === report.control.runs) {
    return `Replays run: ${String(report.totalReplays)} (control only).`;
  }
  return `Replays run: ${String(report.totalReplays)} (${String(report.control.runs)} control + ${String(report.totalReplays - report.control.runs)} with one change each).`;
}

export function labelled(prefix: string, text: string | null): string | null {
  return text === null ? null : `${prefix}: ${text}`;
}

export function showWording(report: CauseReport): boolean {
  return report.wording !== null && report.wording.accepted && report.wording.reply !== null;
}

export function bedrockChipText(report: CauseReport): string {
  return `Worded by Amazon Bedrock · checked against ${String(report.totalReplays)} replays`;
}

export function bedrockInputText(report: CauseReport): string | null {
  return report.wording !== null ? JSON.stringify(report.wording.input, null, 2) : null;
}

export function showHonest(report: CauseReport): boolean {
  return report.verdict === 'needs-real-value' && report.honest !== null;
}

export function factLines(card: HonestCard): string[] {
  return card.facts.map((fact) => `${fact.label}: ${fact.value}`);
}
