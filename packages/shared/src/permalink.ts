import { GITHUB_REPO } from './constants.ts';
import type { SourceSite } from './types.ts';

export function permalink(site: SourceSite | null, sha: string, repo?: string): string | null {
  if (site === null || !/^[0-9a-f]{40}$/.test(sha)) return null;
  return `https://github.com/${repo ?? GITHUB_REPO}/blob/${sha}/${site.path}#L${site.line}`;
}
