import type { FlipId, PropertyId } from '@btm/shared';

export interface IdentityFlip {
  id: FlipId;
  label: string;
  property: PropertyId;
  apply: (canonicalEmail: string) => string | null;
}

export const EMAIL_IDENTITY_FLIPS: readonly IdentityFlip[] = [];
