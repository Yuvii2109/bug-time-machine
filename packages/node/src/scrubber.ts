import type { FieldKind } from '@btm/shared';

export interface Scrubber { register(raw: string, kind: FieldKind): void; scrub(text: string): string }
