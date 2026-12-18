import type { CauseReport } from '@btm/shared';

export function formatCausesTable(report: CauseReport): string[] {
  const lines = [
    `Verdict: ${report.verdictText} Control ${report.control.sameFailure}/${report.control.runs}: ${report.control.signature}`,
  ];

  for (const row of report.rows) {
    const cell = row.runs === 0 ? 'n/a' : `${row.failed}/${row.runs}`;
    lines.push(`${row.label.padEnd(40)}${cell.padEnd(5)}  ${row.note}`);
  }

  lines.push(...report.headline);
  lines.push(`${report.totalReplays} replays in ${report.ms} ms`);
  return lines;
}

export function parseCausesArgs(argv: readonly string[]): { file: string; json: boolean } | null {
  const [file, option] = argv;
  if (argv.length === 1 && file !== undefined && !file.startsWith('-')) {
    return { file, json: false };
  }
  if (argv.length === 2 && file !== undefined && !file.startsWith('-') && option === '--json') {
    return { file, json: true };
  }
  return null;
}
