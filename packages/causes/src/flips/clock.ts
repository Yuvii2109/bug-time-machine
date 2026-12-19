import type { Capsule, ClockFinding, Outcome, ReplayOutcome, ReplayTarget } from '@btm/shared';
import { SOCIETY_TZ_DEFAULT } from '@btm/shared';
import { classify, runVariant } from '../runner.ts';

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MINUTES = 24 * 60;

// A-T19 rules 2 to 4: one run per hour of the recorded day in the zone, then a minute bisection
// for each boundary. Every run is sequential (never in parallel).
export async function clockFinding(target: ReplayTarget, capsule: Capsule, zone: string): Promise<ClockFinding> {
  const dayStart = dayStartOf(capsule.instant.timeEpoch, zone);
  const hours: ClockFinding['hours'] = [];
  for (let hour = 0; hour < 24; hour += 1) {
    const outcome = await outcomeAt(target, capsule, dayStart + hour * HOUR_MS);
    hours.push({ at: `${twoDigits(hour)}:00`, outcome });
  }

  // Neighbouring hours, then the wrap pair (23, the next day's 00:00), whose 00:00 is not run:
  // its outcome is taken as hour 0's (internal choice, A-T19 rule 4). A boundary needs one wrong
  // side and one right side: an hour that is neither (inconclusive, not-applicable) makes none.
  const boundaries: ClockFinding['boundaries'] = [];
  for (let hour = 0; hour < 24; hour += 1) {
    const loSide = sideOf(hours[hour]?.outcome);
    const hiSide = sideOf(hours[(hour + 1) % 24]?.outcome);
    if (loSide === null || hiSide === null || loSide === hiSide) continue;
    const boundary = await bisect(target, capsule, zone, dayStart + hour * HOUR_MS, hour, loSide);
    if (boundary !== null) boundaries.push(boundary);
  }
  return { zone, hours, boundaries };
}

// IST for Asia/Kolkata (SOCIETY_TZ_DEFAULT), else the zone id.
export function zoneLabelOf(zone: string): string {
  return zone === SOCIETY_TZ_DEFAULT ? 'IST' : zone;
}

async function bisect(
  target: ReplayTarget,
  capsule: Capsule,
  zone: string,
  hourStart: number,
  hour: number,
  loSide: Side,
): Promise<ClockFinding['boundaries'][number] | null> {
  let lo = 0;
  let hi = 60;
  while (hi - lo > 1) {
    const middle = Math.floor((lo + hi) / 2);
    const middleSide = sideOf(await outcomeAt(target, capsule, hourStart + middle * MINUTE_MS));
    // A middle minute that is neither wrong nor right ends this boundary with no result.
    if (middleSide === null) return null;
    if (middleSide === loSide) lo = middle;
    else hi = middle;
  }
  const loWrong = loSide === 'wrong';
  const loAt = clockText(hour * 60 + lo);
  const hiAt = clockText(hour * 60 + hi);
  const hiUtc = clockText(Math.floor((hourStart + hi * MINUTE_MS) / MINUTE_MS));
  return {
    failsAt: loWrong ? loAt : hiAt,
    passesAt: loWrong ? hiAt : loAt,
    note: `${hiAt} ${zoneLabelOf(zone)} = ${hiUtc} UTC`,
  };
}

type Side = 'wrong' | 'right';

// A-T19 rule 3: wrong means same-failure or different-failure; right means pass; else neither (null).
function sideOf(outcome: Outcome | undefined): Side | null {
  if (outcome === 'same-failure' || outcome === 'different-failure') return 'wrong';
  if (outcome === 'pass') return 'right';
  return null;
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

// Minutes since a midnight as HH:MM, wrapping at 24 hours (minute 60 of hour 23 is 00:00).
function clockText(minutes: number): string {
  const ofDay = ((minutes % DAY_MINUTES) + DAY_MINUTES) % DAY_MINUTES;
  return `${twoDigits(Math.floor(ofDay / 60))}:${twoDigits(ofDay % 60)}`;
}

function twoDigits(value: number): string {
  return String(value).padStart(2, '0');
}
