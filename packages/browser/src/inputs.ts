import type { FieldKind, InputStep } from '@btm/shared';
import type { TargetSource } from './targets.ts';

export function isSecretField(el: TargetSource): boolean {
  throw new Error('not implemented');
}

export function fieldKindOf(el: TargetSource): FieldKind {
  throw new Error('not implemented');
}

export function inputStepOf(el: TargetSource, value: string, counts: { pasted: number; edits: number }, t: number): InputStep {
  throw new Error('not implemented');
}
