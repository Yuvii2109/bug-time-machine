import type { Capsule } from '@btm/shared';

export function refake(capsule: Capsule, n: number): Capsule {
  void capsule;
  void n;
  throw new Error('not implemented');
}

export function rebuildCopies(capsule: Capsule, standInId: string, newCanonical: string): Capsule {
  void capsule;
  void standInId;
  void newCanonical;
  throw new Error('not implemented');
}
