import type { CauseReport, Capsule, Episode, Item, JsonValue, Ticket } from './types.ts';

/** The item's parsed json, or null when it is missing, does not parse, or is not a non-null object (rule 1). */
function parsed(json: JsonValue | undefined): object | null {
  if (typeof json !== 'string') return null;
  let value: unknown;
  try {
    value = JSON.parse(json);
  } catch {
    return null;
  }
  return typeof value === 'object' && value !== null ? value : null;
}

/** Rule 2: an item counts only when expiresAt is a number greater than now. */
function counts(item: Item, now: number): boolean {
  return typeof item.expiresAt === 'number' && item.expiresAt > now;
}

function text(value: JsonValue | undefined): string {
  return typeof value === 'string' ? value : '';
}

function descending(a: string, b: string): number {
  if (a === b) return 0;
  return a < b ? 1 : -1;
}

/** CONTRACTS 6.3 T1 to T7. Never throws. */
export function ticketFromItems(items: readonly Item[], nowEpochSeconds: number): Ticket | null {
  const live = items.filter((item) => counts(item, nowEpochSeconds));
  const reported = live.some((item) => item.type === 'REPORT');
  const capsules: { item: Item; capsule: Capsule }[] = [];
  for (const item of live) {
    if (item.type !== 'CAP' || !text(item.sk).startsWith('CAP#')) continue;
    const hidden = 'hiddenAfter' in item && !(typeof item.hiddenAfter === 'number' && item.hiddenAfter > nowEpochSeconds);
    if (hidden && !reported) continue;
    const capsule = parsed(item.json);
    if (capsule !== null) capsules.push({ item, capsule: capsule as Capsule });
  }
  capsules.sort(
    (a, b) => descending(text(a.item.createdAt), text(b.item.createdAt)) || descending(text(a.item.sk), text(b.item.sk)),
  );
  const newest = capsules[0];
  if (newest === undefined) return null;
  const capsule = newest.capsule;
  const episodeItem = live.find((item) => item.type === 'EPISODE');
  const analysisItem = live.find((item) => item.type === 'ANALYSIS' && item.sk === `ANALYSIS#${capsule.spanId}`);
  return {
    v: 1,
    id: capsule.traceId,
    capsule,
    otherCapsules: capsules.length - 1,
    episode: parsed(episodeItem?.json) as Episode | null,
    analysis: parsed(analysisItem?.json) as CauseReport | null,
    reported,
  };
}
