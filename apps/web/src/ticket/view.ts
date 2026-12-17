import { describe } from '@btm/shared';
import type { Capsule, CopyRole } from '@btm/shared';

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
