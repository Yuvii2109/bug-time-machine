import { describe } from '@btm/shared';
import type { Capsule, CopyRole, DbTapeEntry, Item, ShadowProbe, TraceId } from '@btm/shared';

export interface StandInRow { where: string; role: string; value: string }

export function sha7(sha: string): string {
  return /^[0-9a-f]{40}$/.test(sha) ? sha.slice(0, 7) : 'unknown';
}

export function whereItFailed(capsule: Capsule): string {
  if (capsule.site === null) return 'unknown';
  return `${capsule.site.fn}, ${capsule.site.path}:${String(capsule.site.line)}`;
}

export function requestLine(capsule: Capsule): string {
  const base = `${capsule.request.method} ${capsule.request.rawPath} → ${String(capsule.response.statusCode)}`;
  return capsule.response.code !== null ? `${base} ${capsule.response.code}` : base;
}

export function fingerprintLines(capsule: Capsule): { path: string; text: string }[] {
  return Object.entries(capsule.fingerprints).map(([path, fp]) => ({ path, text: describe(fp) }));
}

export function roleWord(role: CopyRole): string {
  if (role === 'input') return 'Typed';
  if (role === 'lookup') return 'Looked up';
  return 'Stored';
}

export function standInRows(capsule: Capsule): StandInRow[] {
  const rows: StandInRow[] = [];
  for (const s of capsule.standIns) {
    for (const copy of s.copies) {
      rows.push({ where: copy.path, role: roleWord(copy.role), value: copy.value });
    }
  }
  return rows;
}

export function standInSummary(capsule: Capsule): string[] {
  const lines: string[] = [];
  for (const s of capsule.standIns) {
    if (s.kind === 'secret') {
      lines.push('We dropped a secret value. It was never stored.');
      continue;
    }
    lines.push(
      s.kind === 'email'
        ? 'We swapped your email for a fake one with the same shape.'
        : 'We swapped a text value for a fake one with the same shape.',
    );
    const firstCopy = s.copies.find((c) => c.role === 'input') ?? s.copies[0];
    if (firstCopy !== undefined) {
      lines.push(`Fake value: ${firstCopy.value}`);
    }
    if (s.kept.length > 0) {
      lines.push(`Kept: ${s.kept.join(', ')}.`);
    }
    if (s.notKept.length > 0) {
      lines.push(`Not kept: ${s.notKept.join(', ')}.`);
    }
  }
  return lines;
}

function isPlainObject(value: unknown): value is Item {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function keyText(key: Item): string {
  return Object.entries(key)
    .map(([name, v]) => {
      const formatted = typeof v === 'string' ? v : typeof v === 'number' || typeof v === 'boolean' ? String(v) : JSON.stringify(v);
      return `${name}=${formatted}`;
    })
    .join(', ');
}

export function tapeLine(entry: DbTapeEntry): string {
  let what = '';
  if (isPlainObject(entry.input.Key)) {
    what = keyText(entry.input.Key);
  } else if (isPlainObject(entry.input.Item)) {
    const pkSk: Item = {};
    if (entry.input.Item.pk !== undefined) pkSk.pk = entry.input.Item.pk;
    if (entry.input.Item.sk !== undefined) pkSk.sk = entry.input.Item.sk;
    what = keyText(pkSk);
  } else if (isPlainObject(entry.input.ExpressionAttributeValues)) {
    what = keyText(entry.input.ExpressionAttributeValues);
  }

  let outcomeText: string;
  if (entry.outcome.kind === 'found') {
    outcomeText = 'found';
  } else if (entry.outcome.kind === 'not-found') {
    outcomeText = 'not found';
  } else if (entry.outcome.kind === 'written') {
    outcomeText = 'written';
  } else if (entry.outcome.kind === 'items') {
    const count = entry.outcome.items.length;
    outcomeText = count === 1 ? '1 item' : `${String(count)} items`;
  } else {
    outcomeText = `error ${entry.outcome.name}`;
  }

  return `${String(entry.i)}. ${entry.op} ${entry.table}${what !== '' ? ` ${what}` : ''} → ${outcomeText}`;
}

const PROBE_LABELS = {
  lower: 'lowercase',
  trim: 'trimmed',
  nfc: 'NFC',
  canonical: 'lowercase and trimmed',
} as const;

export function probeText(probe: ShadowProbe): string {
  return `${PROBE_LABELS[probe.operator]}: ${keyText(probe.key)} → ${probe.found ? 'found' : 'not found'}`;
}

export function replayCommands(id: TraceId): string[] {
  return [`npm run btm -- pull ${id}`, `npm run btm -- replay ${id}`];
}

export function otherCapsulesNote(count: number): string | null {
  if (count === 0) return null;
  if (count === 1) return 'This trace has 1 other capture. The newest one is shown.';
  return `This trace has ${String(count)} other captures. The newest one is shown.`;
}

export function capturedAtText(createdAt: string): string {
  const m = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2}:\d{2})(?:\.\d+)?Z$/.exec(createdAt);
  return m !== null ? `Captured ${m[1] ?? ''} ${m[2] ?? ''} UTC` : `Captured ${createdAt}`;
}
