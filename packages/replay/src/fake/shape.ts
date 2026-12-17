import type { CopyShape } from '@btm/shared';

export function copyShapeOf(value: string, kind: 'email' | 'text'): CopyShape {
  throw new Error('not implemented');
}

export function applyShape(canonicalValue: string, shape: CopyShape, kind: 'email' | 'text'): string {
  throw new Error('not implemented');
}
