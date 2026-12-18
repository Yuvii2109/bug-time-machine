import type { FlipId, PropertyId } from '@btm/shared';

export interface IdentityFlip {
  id: FlipId;
  label: string;
  property: PropertyId;
  apply: (canonicalEmail: string) => string | null;
}

function partsOf(canonicalEmail: string): { local: string; domain: string } | null {
  const at = canonicalEmail.lastIndexOf('@');
  if (at <= 0 || at === canonicalEmail.length - 1) return null;
  return { local: canonicalEmail.slice(0, at), domain: canonicalEmail.slice(at + 1) };
}

function shorterLocal(canonicalEmail: string): string | null {
  const parts = partsOf(canonicalEmail);
  if (parts === null) return null;
  const separators = /[._+\- ]/u;
  const segments = parts.local.split(separators);
  let local: string;
  if (segments.length >= 2) {
    const separator = Math.max(
      parts.local.lastIndexOf('.'),
      parts.local.lastIndexOf('_'),
      parts.local.lastIndexOf('+'),
      parts.local.lastIndexOf('-'),
      parts.local.lastIndexOf(' '),
    );
    local = parts.local.slice(0, separator);
  } else {
    const codePoints = Array.from(parts.local);
    local = codePoints.slice(0, Math.max(1, codePoints.length - 2)).join('');
  }
  if (local === parts.local || local.length === 0) return null;
  return `${local}@${parts.domain}`;
}

function otherDomain(canonicalEmail: string): string | null {
  const parts = partsOf(canonicalEmail);
  if (parts === null) return null;
  return `${parts.local}@${parts.domain === 'mail.test' ? 'post.test' : 'mail.test'}`;
}

function plusTag(canonicalEmail: string): string | null {
  const parts = partsOf(canonicalEmail);
  if (parts === null || parts.local.includes('+')) return null;
  return `${parts.local}+news@${parts.domain}`;
}

function digits(canonicalEmail: string): string | null {
  const parts = partsOf(canonicalEmail);
  if (parts === null) return null;
  return `${parts.local}42@${parts.domain}`;
}

export const EMAIL_IDENTITY_FLIPS: readonly IdentityFlip[] = [
  { id: 'shorter-local', label: 'Shorter local part', property: 'length', apply: shorterLocal },
  { id: 'other-domain', label: 'Other domain', property: 'domain', apply: otherDomain },
  { id: 'plus-tag', label: '+tag', property: 'plus-tag', apply: plusTag },
  { id: 'digits', label: 'Digits', property: 'digits', apply: digits },
];
