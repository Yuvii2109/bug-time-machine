import type { BtmLogLine } from '@btm/shared';

/** The only stdout writer in Lambda code (CONTRACTS 2.4). It never throws. */
export function writeLogLine(line: BtmLogLine): void {
  try {
    process.stdout.write(JSON.stringify(line) + '\n');
  } catch {
    // A closed or broken stdout must never break the request.
  }
}
