// The WebFn embed step of npm run deploy (B-T11c; docs/DEPLOY.md section 13): build the web app, then write
// services/btm-api/src/web-entry-gen.ts (git-ignored), the entry sam build bundles into WebFn. The pure parts (content
// types, base64, the module text) are renderWebEntry in services/btm-api/src/web.ts, tested there; this file only runs
// npm and reads and writes files. It imports web.ts by path because the @btm/btm-api root is BtmApiFn's handler.
// On its own, `node scripts/embed-web.ts` does the same two steps and touches no AWS: a checkout that never ran
// npm run deploy needs it once before a plain `sam build --build-in-source` (local replay, docs/DEPLOY.md section 10).
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderWebEntry } from '../services/btm-api/src/web.ts';
import type { WebFile } from '../services/btm-api/src/web.ts';
import { fail, run } from './guard.ts';

const BUILD_ARGS: readonly string[] = ['run', 'build', '-w', '@btm/web'];
const DIST_DIR = fileURLToPath(new URL('../apps/web/dist', import.meta.url));
const ENTRY_FILE = fileURLToPath(new URL('../services/btm-api/src/web-entry-gen.ts', import.meta.url));

/** vite build of @btm/web into apps/web/dist, with VITE_GIT_SHA set in the child only. Throws when the build fails. */
export function buildWeb(sha: string): void {
  // on Windows npm is npm.cmd, which only cmd.exe can start (as in deploy-web.ts)
  const onWindows = process.platform === 'win32';
  const file = onWindows ? 'cmd.exe' : 'npm';
  const args = onWindows ? ['/d', '/s', '/c', 'npm', ...BUILD_ARGS] : [...BUILD_ARGS];
  execFileSync(file, args, { stdio: 'inherit', env: { ...process.env, VITE_GIT_SHA: sha } });
}

/** Every file under apps/web/dist, embedded in WebFn's entry. Throws when dist has no index.html or a file cannot be read. */
export function writeWebEntry(): void {
  const files: WebFile[] = readdirSync(DIST_DIR, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => {
      const full = join(entry.parentPath, entry.name);
      return { path: relative(DIST_DIR, full), bytes: readFileSync(full) };
    });
  if (!files.some((f) => f.path === 'index.html')) throw new Error('apps/web/dist has no index.html');
  writeFileSync(ENTRY_FILE, renderWebEntry(files));
}

if (import.meta.main) {
  try {
    buildWeb(run('git', ['rev-parse', 'HEAD']));
  } catch {
    fail('embed-web', 'web build failed (see the output above)');
  }
  try {
    writeWebEntry();
  } catch {
    fail('embed-web', 'cannot embed apps/web/dist in services/btm-api/src/web-entry-gen.ts');
  }
  console.log('Wrote services/btm-api/src/web-entry-gen.ts');
}
