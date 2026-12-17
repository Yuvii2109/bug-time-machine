import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { basename } from 'node:path';

export const STACK_RE = /^btm-(yuvraj|a|b|live|fixed)$/;

const SAM_ARG_RE = /^[A-Za-z0-9@._:=/,+-]+$/;   // CONTRACTS 7.4 pattern (the \/ escape is not needed inside a class)
const MAX_BUFFER = 256 * 1024 * 1024;
const ACCOUNT_ID_RE = /^\d{12}$/;

/** The calling script's prefix, e.g. "deploy" for scripts/deploy.ts. Used only where a helper has no prefix parameter. */
function scriptPrefix(): string {
  return basename(process.argv[1] ?? 'script', '.ts');
}

export function fail(prefix: string, message: string): never {
  console.error(`${prefix}: ${message}`);
  process.exit(1);
}

export function loadEnvLocal(prefix: string): void {
  if (!existsSync('.env.local')) fail(prefix, 'no .env.local; copy .env.local.example and fill it in (docs/DEPLOY.md)');
  process.loadEnvFile('.env.local');
}

export function argValue(argv: readonly string[], flag: string): string | undefined {
  const i = argv.indexOf(flag);
  if (i < 0) return undefined;
  const value = argv[i + 1];
  return value === undefined || value.startsWith('--') ? undefined : value;
}

export function hasFlag(argv: readonly string[], flag: string): boolean {
  return argv.includes(flag);
}

export function stackFrom(argv: readonly string[], prefix: string): string {
  const stack = argValue(argv, '--stack') ?? process.env['BTM_STACK'];
  if (stack === undefined || stack === '') fail(prefix, 'no stack; pass --stack <name> or set BTM_STACK in .env.local');
  if (!STACK_RE.test(stack)) fail(prefix, `unknown stack "${stack}"; use btm-yuvraj, btm-a, btm-b, btm-live or btm-fixed`);
  return stack;
}

export function run(cmd: 'git' | 'aws' | 'sam', args: readonly string[], inherit?: boolean): string {
  let file: string = cmd;
  let argv: string[] = [...args];
  if (process.platform === 'win32' && cmd === 'sam') {
    for (const arg of args) {
      if (!SAM_ARG_RE.test(arg)) fail(scriptPrefix(), 'unsafe argument for sam on Windows');
    }
    file = 'cmd.exe';
    argv = ['/d', '/s', '/c', 'sam', ...args];
  }
  if (inherit === true) {
    execFileSync(file, argv, { stdio: 'inherit' });
    return '';
  }
  const out = execFileSync(file, argv, { encoding: 'utf8', maxBuffer: MAX_BUFFER, stdio: ['ignore', 'pipe', 'inherit'] });
  return out.trim();
}

export function accountGuard(prefix: string): void {
  const expected = process.env['TEAM_ACCOUNT_ID'] ?? '';
  if (!ACCOUNT_ID_RE.test(expected)) fail(prefix, 'TEAM_ACCOUNT_ID is missing or not 12 digits in .env.local');
  let actual: string;
  try {
    actual = run('aws', ['sts', 'get-caller-identity', '--profile', 'btm', '--query', 'Account', '--output', 'text']);
  } catch {
    fail(prefix, 'cannot read the account of profile btm; sign in again (docs/DEPLOY.md section 1)');
  }
  if (actual !== expected) fail(prefix, 'profile btm is signed in to a different AWS account than TEAM_ACCOUNT_ID');
  const awsNames = Object.keys(process.env).filter((name) => name.startsWith('AWS_'));
  if (awsNames.length > 0) fail(prefix, `unset these variables first: ${awsNames.join(', ')}`);
}

export function stackOutputs(stack: string): Record<string, string> {
  const json = run('aws', [
    'cloudformation', 'describe-stacks', '--profile', 'btm', '--stack-name', stack,
    '--query', 'Stacks[0].Outputs', '--output', 'json',
  ]);
  const outputs = JSON.parse(json) as Array<{ OutputKey: string; OutputValue: string }> | null;
  const map: Record<string, string> = {};
  for (const output of outputs ?? []) map[output.OutputKey] = output.OutputValue;
  return map;
}
