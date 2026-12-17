import type { Capsule, RawCapture, ValueKind } from '@btm/shared';

export interface FakeOptions {
  key: Uint8Array;
  valueKinds?: Record<string, ValueKind>;
}

export function fakeCapsule(raw: RawCapture, options: FakeOptions): Capsule {
  void raw;
  void options;
  throw new Error('not implemented');
}
