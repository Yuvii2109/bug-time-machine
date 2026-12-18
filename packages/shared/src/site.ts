import { APP_SKIP_PREFIXES, STACK_FRAME_RE } from './constants.ts';
import type { SourceSite } from './types.ts';

const REPO_PATH_RE = /(?:^|\/)((?:apps|packages|services|tools)\/[^/]+\/(?:src|test|mock)\/.+)$/;

export function siteFromStack(stack: string | undefined, skipPrefixes?: readonly string[]): SourceSite | null {
  if (stack === undefined) return null;
  const prefixes = skipPrefixes ?? APP_SKIP_PREFIXES;
  for (const line of stack.split('\n')) {
    const frame = STACK_FRAME_RE.exec(line);
    if (frame === null) continue;
    const capturedFile = frame[2];
    if (capturedFile === undefined) continue;
    let file = capturedFile;
    if (/%[0-9a-f]{2}/i.test(file)) {
      try {
        file = decodeURIComponent(file);
      } catch {
        continue;
      }
    }
    file = file.replaceAll('\\', '/');
    const pathMatch = REPO_PATH_RE.exec(file);
    if (pathMatch === null) continue;
    const path = pathMatch[1];
    if (path === undefined || frame[3] === undefined) continue;
    if (prefixes.some((prefix) => path.startsWith(prefix))) continue;
    const fn = frame[1]?.replace(/^async /, '') || '<anonymous>';
    return { fn, path, line: Number(frame[3]) };
  }
  return null;
}
