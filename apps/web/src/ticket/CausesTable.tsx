import type { CauseRow } from '@btm/shared';
import { COPY } from '../copy.ts';
import { causeRowsForDisplay, failedHeader } from './causes.ts';

export interface CausesTableProps {
  rows: readonly CauseRow[];
  namesPerFlip: number;
}

export function CausesTable({ rows, namesPerFlip }: CausesTableProps) {
  const displayRows = causeRowsForDisplay(rows);
  return (
    <div className="btm-table-wrap">
      <table data-testid="causes-table">
        <thead>
          <tr>
            <th>{COPY.colChange}</th>
            <th>{failedHeader(namesPerFlip)}</th>
            <th>{COPY.colNote}</th>
          </tr>
        </thead>
        <tbody>
          {displayRows.map((row) => (
            <tr key={row.key}>
              <td>{row.label}</td>
              <td>{row.failed}</td>
              <td>{row.strong ? <strong>{row.note}</strong> : row.note}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
