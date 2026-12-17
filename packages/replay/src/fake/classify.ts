import type { ValueKind } from '@btm/shared';

export type LeafRole = 'input' | 'lookup' | 'stored' | 'structural';

export function leafRoleOf(path: string): LeafRole {
  throw new Error('not implemented');
}

export function classifyLeaf(fieldName: string, value: string, valueKinds?: Record<string, ValueKind>): ValueKind {
  throw new Error('not implemented');
}
