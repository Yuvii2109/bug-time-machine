import type { SourceSite } from './types.ts';

/** Stub until A-T10: keeps both parameter names, uses neither, always null (every signature ends in "@ unknown"). */
export function siteFromStack(stack: string | undefined, skipPrefixes?: readonly string[]): SourceSite | null {
  return null;
}
