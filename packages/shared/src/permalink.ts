import type { SourceSite } from './types.ts';

export function permalink(site: SourceSite | null, sha: string, repo?: string): string | null {
  throw new Error('not implemented');
}
