import { execFile, spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { TRACE_ID_RE } from '@btm/shared';
import type { Ref, Ticket } from '@btm/shared';
import { specLines } from './generate.ts';
import { startReplayServer } from './replay-server.ts';
import type { ReplayTarget } from './replay-server.ts';

function resolvePlaywrightCli(repoRoot: string): string {
  try {
    const req = createRequire(import.meta.url);
    return req.resolve('@playwright/test/cli');
  } catch {
    return join(repoRoot, 'node_modules', '@playwright', 'test', 'cli.js');
  }
}

async function waitForServer(url: string, timeoutMs: number): Promise<boolean> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url);
      if (res.status < 500) return true;
    } catch {
      // Keep polling until deadline.
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  return false;
}

function stopChild(child: ReturnType<typeof spawn>): Promise<void> {
  return new Promise((resolve) => {
    if (child.pid === undefined || child.exitCode !== null) {
      resolve();
      return;
    }
    if (process.platform === 'win32') {
      execFile('taskkill', ['/pid', String(child.pid), '/T', '/F'], () => resolve());
    } else {
      child.once('exit', () => resolve());
      child.kill('SIGTERM');
    }
  });
}

function runPlaywright(cliPath: string, btmDir: string, ref: Ref, repoRoot: string): Promise<boolean> {
  return new Promise((resolve) => {
    const child = spawn(
      process.execPath,
      [cliPath, 'test', '--config', btmDir, ref, '--headed', '--workers=1', '--reporter=line'],
      { cwd: repoRoot, stdio: 'inherit' },
    );
    child.once('error', () => resolve(false));
    child.once('exit', () => resolve(true));
  });
}

export async function replayInBrowser(ref: Ref, repoRoot: string): Promise<number> {
  if (!TRACE_ID_RE.test(ref)) {
    console.error(`replay --browser: ${ref} is not a ticket id (32 lowercase hex characters)`);
    return 2;
  }

  const btmDir = join(repoRoot, '.btm');
  const ticketPath = join(btmDir, `${ref}.ticket.json`);
  if (!existsSync(ticketPath)) {
    console.error(`replay --browser: .btm/${ref}.ticket.json not found. Run: npm run btm -- pull ${ref}`);
    return 2;
  }

  try {
    const pkgName = '@playwright/test';
    await import(pkgName);
  } catch {
    console.error(
      'replay --browser: Playwright is not installed. Run: npm install -D -w @btm/cli @playwright/test@1.65.2 --save-exact, then npx playwright install chromium',
    );
    return 5;
  }

  const ticket = JSON.parse(readFileSync(ticketPath, 'utf8')) as Ticket;
  if (ticket.episode === null) {
    console.error(`replay --browser: ticket ${ref} has no episode steps`);
    return 1;
  }

  mkdirSync(btmDir, { recursive: true });
  const specPath = join(btmDir, `${ref}.spec.ts`);
  const resultPath = join(btmDir, `${ref}.result.json`);
  writeFileSync(specPath, `${specLines(ticket.episode, ticket.capsule).join('\n')}\n`, 'utf8');
  if (existsSync(resultPath)) {
    try {
      unlinkSync(resultPath);
    } catch {
      // Ignore stale cleanup failure.
    }
  }

  process.env.BTM_REPLAY_ALLOWED = 'true';
  process.env.AWS_ENDPOINT_URL_DYNAMODB = 'http://127.0.0.1:9';
  process.env.AWS_REGION = 'ap-southeast-2';
  process.env.AWS_ACCESS_KEY_ID = 'replay';
  process.env.AWS_SECRET_ACCESS_KEY = 'replay';

  const darwazaBtm = (await import('@btm/darwaza-btm')) as unknown as ReplayTarget;
  const replayServer = await startReplayServer(ticket.capsule, darwazaBtm, 8788);

  const viteChild =
    process.platform === 'win32'
      ? spawn('cmd.exe', ['/d', '/s', '/c', 'npm', 'run', 'dev'], {
          cwd: repoRoot,
          env: { ...process.env, BTM_API_URL: 'http://127.0.0.1:8788' },
          stdio: 'inherit',
        })
      : spawn('npm', ['run', 'dev'], {
          cwd: repoRoot,
          env: { ...process.env, BTM_API_URL: 'http://127.0.0.1:8788' },
          stdio: 'inherit',
        });

  try {
    const up = await waitForServer('http://localhost:5173/', 30_000);
    if (!up) {
      console.error('replay --browser: the dev server did not start');
      return 5;
    }

    const cliPath = resolvePlaywrightCli(repoRoot);
    const started = await runPlaywright(cliPath, btmDir, ref, repoRoot);
    if (!started) return 5;
  } finally {
    await stopChild(viteChild);
    await replayServer.close();
  }

  const method = ticket.episode.trigger.kind === 'request' ? ticket.episode.trigger.method : ticket.capsule.request.method;
  const route = ticket.episode.trigger.kind === 'request' ? ticket.episode.trigger.route : ticket.capsule.request.rawPath;
  const recorded = ticket.capsule.response.statusCode;

  if (!existsSync(resultPath)) {
    console.log(`Browser replay: saw no response on ${method} ${route} (recorded ${String(recorded)}).`);
    return 1;
  }
  const result = JSON.parse(readFileSync(resultPath, 'utf8')) as { status?: number };
  if (typeof result.status !== 'number') {
    console.log(`Browser replay: saw no response on ${method} ${route} (recorded ${String(recorded)}).`);
    return 1;
  }
  console.log(`Browser replay: saw ${String(result.status)} on ${method} ${route} (recorded ${String(recorded)}).`);
  return result.status === recorded ? 0 : 1;
}
