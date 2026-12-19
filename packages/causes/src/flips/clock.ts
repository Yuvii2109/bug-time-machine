import type { Capsule, ClockFinding, Outcome, ReplayOutcome, ReplayTarget } from '@btm/shared';
import { classify, runVariant } from '../runner.ts';

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;

// A-T19 rules 2 and 3: one run per hour of the recorded day in the zone, in order (never in parallel).
export async function clockFinding(target: ReplayTarget, capsule: Capsule, zone: string): Promise<ClockFinding> {
  const dayStart = dayStartOf(capsule.instant.timeEpoch, zone);
  const hours: ClockFinding['hours'] = [];
  for (let hour = 0; hour < 24; hour += 1) {
    const outcome = await outcomeAt(target, capsule, dayStart + hour * HOUR_MS);
    hours.push({ at: `${twoDigits(hour)}:00`, outcome });
  }
  return { zone, hours, boundaries: [] };
}

async function outcomeAt(target: ReplayTarget, capsule: Capsule, timeEpoch: number): Promise<Outcome> {
  const moved: Capsule = { ...capsule, instant: { ...capsule.instant, timeEpoch } };
  let outcome: ReplayOutcome;
  try {
    outcome = await runVariant(target, moved);
  } catch {
    // As in analyze: a run that throws inside the engine counts as inconclusive.
    outcome = { kind: 'unsupported', op: 'replay', ms: 0 };
  }
  return classify(outcome, capsule.signature);
}

// Midnight at the start of the recorded instant's date in the zone, in epoch ms.
// Known limit: assumes no daylight saving change that day.
function dayStartOf(timeEpoch: number, zone: string): number {
  const localDate = new Intl.DateTimeFormat('en-CA', { timeZone: zone }).format(timeEpoch);
  return Date.parse(`${localDate}T00:00:00.000Z`) - offsetMinutesOf(timeEpoch, zone) * MINUTE_MS;
}

// The zone's UTC offset at the instant, in minutes: 'GMT+05:30' → 330, 'GMT' → 0.
function offsetMinutesOf(timeEpoch: number, zone: string): number {
  const part = new Intl.DateTimeFormat('en-US', { timeZone: zone, timeZoneName: 'longOffset' })
    .formatToParts(timeEpoch)
    .find((candidate) => candidate.type === 'timeZoneName');
  const match = /^GMT([+-])(\d{2}):(\d{2})$/.exec(part?.value ?? '');
  if (match === null) return 0;
  const minutes = Number(match[2]) * 60 + Number(match[3]);
  return match[1] === '-' ? -minutes : minutes;
}

function twoDigits(value: number): string {
  return String(value).padStart(2, '0');
}
