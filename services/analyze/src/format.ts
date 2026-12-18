import type { CauseReport } from '@btm/shared';

export function formatCausesTable(report: CauseReport): string[] {
  throw new Error('not implemented');
}

export function parseCausesArgs(argv: readonly string[]): { file: string; json: boolean } | null {
  throw new Error('not implemented');
}
