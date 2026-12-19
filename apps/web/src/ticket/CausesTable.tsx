import type { CauseRow } from '@btm/shared';
import { COPY } from '../copy.ts';
import { causeRowsForDisplay, failedHeader } from './causes.ts';

export interface CausesTableProps {
  rows: readonly CauseRow[];
  namesPerFlip: number;
}

// Colour hooks only: "8/8" (every run failed), "0/8" (none), anything in between, or "n/a".
function failedTone(failed: string): string | null {
  if (failed === 'n/a') return 'na';
  const m = /^(\d+)\/(\d+)/.exec(failed);
  if (m === null) return null;
  if (m[1] === '0') return 'none';
  return m[1] === m[2] ? 'all' : 'some';
}

function noteTone(note: string): string {
  if (note === 'fixes it') return 'fix';
  if (note === 'also breaks it') return 'break';
  return 'plain';
}

export function CausesTable({ rows, namesPerFlip }: CausesTableProps) {
  const displayRows = causeRowsForDisplay(rows);
  return (
    <div className="btm-table-wrap">
      <table className="btm-table btm-causes" data-testid="causes-table">
        <thead>
          <tr>
            <th>{COPY.colChange}</th>
            <th className="btm-num">{failedHeader(namesPerFlip)}</th>
            <th>{COPY.colNote}</th>
          </tr>
        </thead>
        <tbody>
          {displayRows.map((row) => {
            const tone = failedTone(row.failed);
            return (
              <tr key={row.key}>
                <td>{row.label}</td>
                <td className="btm-num">
                  {tone === null ? (
                    <span className="btm-grouped">{row.failed}</span>
                  ) : (
                    <span className={`btm-pill btm-pill--${tone}`}>{row.failed}</span>
                  )}
                </td>
                <td className={`btm-note-cell btm-note-cell--${noteTone(row.note)}`}>
                  {row.strong ? <strong>{row.note}</strong> : row.note}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
