import { readFileSync, realpathSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { TRACE_ID_RE } from '@btm/shared';
import { apiUrl } from './api-url.ts';
import { replayInBrowser } from './browser/run.ts';
import { pull } from './pull.ts';
import { replay } from './replay.ts';

function readEnvLocal(repoRoot: string): string | null {
  try {
    return readFileSync(join(repoRoot, '.env.local'), 'utf8');
  } catch {
    return null;
  }
}

export async function main(argv: readonly string[]): Promise<number> {
  const cmd = argv[0];
  if (cmd === undefined || cmd === 'help') {
    console.log('npm run btm -- pull <ref> [--api <url>]');
    console.log('npm run btm -- replay <ref>');
    console.log('npm run btm -- replay --browser <ref>            (stretch 5)');
    console.log('npm run btm -- help');
    return cmd === undefined ? 2 : 0;
  }

  if (cmd === 'pull') {
    const ref = argv[1] ?? '';
    if (!TRACE_ID_RE.test(ref)) {
      console.error(`pull: ${ref} is not a ticket id (32 lowercase hex characters)`);
      return 2;
    }
    const rest = argv.slice(2);
    const apiIdx = rest.indexOf('--api');
    const flag = apiIdx !== -1 ? rest[apiIdx + 1] : undefined;
    const repoRoot = fileURLToPath(new URL('../../..', import.meta.url));
    const api = apiUrl(flag, process.env, readEnvLocal(repoRoot));
    if (api === null) {
      console.error('pull: no API URL. Set BTM_API_URL in .env.local or pass --api <url>');
      return 2;
    }
    return pull(ref, api, repoRoot);
  }

  if (cmd === 'replay') {
    if (argv[1] === '--browser') {
      const ref = argv[2] ?? '';
      const repoRoot = fileURLToPath(new URL('../../..', import.meta.url));
      return replayInBrowser(ref, repoRoot);
    }
    const ref = argv[1] ?? '';
    const repoRoot = fileURLToPath(new URL('../../..', import.meta.url));
    return replay(ref, repoRoot);
  }

  console.error(`btm: unknown command "${cmd}". Run: npm run btm -- help`);
  return 2;
}

const isEntry =
  process.argv[1] !== undefined &&
  (() => {
    try {
      const entry = realpathSync(process.argv[1]);
      const self = realpathSync(fileURLToPath(import.meta.url));
      return process.platform === 'win32' ? entry.toLowerCase() === self.toLowerCase() : entry === self;
    } catch {
      return false;
    }
  })();

if (isEntry) {
  void main(process.argv.slice(2)).then((code) => {
    process.exit(code);
  });
}
