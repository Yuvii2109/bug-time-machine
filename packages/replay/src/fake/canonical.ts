import { KEY_PREFIX_RE } from '@btm/shared';

export function canonical(value: string): string {
  return value.normalize('NFC').trim().toLowerCase();
}

export function splitPrefix(value: string): { prefix: string; rest: string } {
  const match = KEY_PREFIX_RE.exec(value);
  if (match === null) {
    return { prefix: '', rest: value };
  }
  return { prefix: match[0], rest: value.slice(match[0].length) };
}
