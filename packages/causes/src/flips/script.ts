import type { Capsule, FlipId, PropertyId } from '@btm/shared';

export interface ScriptFlip { id: FlipId; label: string; addsLength: boolean; apply: (value: string) => string }

export const SCRIPT_FLIPS: readonly ScriptFlip[] = [];

export function scriptPropertiesOf(value: string): PropertyId[] {
  throw new Error('not implemented');
}

export function scriptTarget(capsule: Capsule): string | null {
  throw new Error('not implemented');
}
