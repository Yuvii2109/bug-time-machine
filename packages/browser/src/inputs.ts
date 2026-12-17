import { SECRET_FIELD_RE, fingerprint } from '@btm/shared';
import type { FieldKind, InputStep } from '@btm/shared';
import { targetOf } from './targets.ts';
import type { TargetSource } from './targets.ts';

// Attribute values are compared lower-cased and trimmed.
function attr(el: TargetSource, name: string): string {
  return (el.getAttribute(name) ?? '').trim().toLowerCase();
}

// B5: password, one-time-code and card fields, or a name that looks secret.
export function isSecretField(el: TargetSource): boolean {
  const autocomplete = attr(el, 'autocomplete');
  return (
    attr(el, 'type') === 'password' ||
    autocomplete === 'one-time-code' ||
    autocomplete.startsWith('cc-') ||
    SECRET_FIELD_RE.test(el.getAttribute('name') ?? '')
  );
}

// B5: data-btm-* attributes are never read (Darwaza has none).
export function fieldKindOf(el: TargetSource): FieldKind {
  if (attr(el, 'type') === 'email' || attr(el, 'autocomplete') === 'email') return 'email';
  const inputMode = attr(el, 'inputmode');
  if (inputMode === 'numeric' || inputMode === 'decimal') return 'number-like';
  return 'text';
}

// The value is read only here, in memory, and never stored (B7, W2).
export function inputStepOf(el: TargetSource, value: string, counts: { pasted: number; edits: number }, t: number): InputStep {
  const secret = isSecretField(el);
  return {
    kind: 'input',
    t,
    target: targetOf(el),
    fp: secret ? null : fingerprint(value, fieldKindOf(el)),
    secret: secret ? (value === '' ? 'empty' : 'filled') : null,
    pasted: counts.pasted,
    edits: counts.edits,
  };
}
