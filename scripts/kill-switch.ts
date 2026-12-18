// npm run kill-switch -- [--stack <name>] [--undo] [--mode event|judging]   (docs/CONTRACTS.md section 7.4; PLAN-Y Y-T10b rule 5)
// Pause: reserved concurrency 0 on every function, then a paused deploy (API throttles 0/0). Undo: a normal deploy, then
// the reserved concurrency is removed.
import { execFileSync } from 'node:child_process';
import { accountGuard, argValue, fail, hasFlag, loadEnvLocal, run, stackFrom } from './guard.ts';

const PREFIX = 'kill-switch';
const UNDO_MODES: readonly string[] = ['event', 'judging'];

/** deploy.ts with the same Node binary, its output shown as it runs. False when it exits non-zero. */
function deploy(stack: string, mode: string): boolean {
  try {
    execFileSync(process.execPath, ['scripts/deploy.ts', '--stack', stack, '--mode', mode], { stdio: 'inherit' });
    return true;
  } catch {
    return false;
  }
}

function setZero(fn: string): void {
  try {
    run('aws', ['lambda', 'put-function-concurrency', '--profile', 'btm', '--function-name', fn, '--reserved-concurrent-executions', '0']);
  } catch {
    fail(PREFIX, `cannot set reserved concurrency 0 on ${fn}; see the output above`);
  }
}

/** The function's reserved concurrency, or undefined when it has none or cannot be read (the caller then sets 0 again). */
function reservedOf(fn: string): number | undefined {
  try {
    const json = run('aws', ['lambda', 'get-function-concurrency', '--profile', 'btm', '--function-name', fn, '--output', 'json']);
    return (JSON.parse(json === '' ? '{}' : json) as { ReservedConcurrentExecutions?: number }).ReservedConcurrentExecutions;
  } catch {
    return undefined;
  }
}

// 1. .env.local, stack, mode, account, then the stack's functions
const argv = process.argv.slice(2);
loadEnvLocal(PREFIX);
const stack = stackFrom(argv, PREFIX);
const undo = hasFlag(argv, '--undo');
const mode = argValue(argv, '--mode') ?? 'event';
if (!UNDO_MODES.includes(mode)) fail(PREFIX, `unknown mode "${mode}"; use event or judging`);
accountGuard(PREFIX);
let functions: string[];
try {
  functions = JSON.parse(run('aws', [
    'cloudformation', 'describe-stack-resources', '--profile', 'btm', '--stack-name', stack,
    '--query', "StackResources[?ResourceType=='AWS::Lambda::Function'].PhysicalResourceId", '--output', 'json',
  ])) as string[];
} catch {
  fail(PREFIX, `cannot list the functions of ${stack}; see the output above`);
}

if (!undo) {
  // 2. Pause: stop every function at once, then deploy paused, then re-check (a deploy may reset the setting)
  for (const fn of functions) setZero(fn);
  if (!deploy(stack, 'paused')) {
    fail(PREFIX, 'functions are stopped (reserved concurrency 0) but the paused deploy failed; see the output above');
  }
  for (const fn of functions) {
    if (reservedOf(fn) !== 0) setZero(fn);
  }
  console.log(`Paused ${stack}`);
} else {
  // 3. Undo: deploy first, and only then let the functions run again
  if (!deploy(stack, mode)) {
    fail(PREFIX, 'the unpause deploy failed; functions are still stopped (reserved concurrency 0); see the output above');
  }
  for (const fn of functions) {
    try {
      run('aws', ['lambda', 'delete-function-concurrency', '--profile', 'btm', '--function-name', fn]);
    } catch {
      fail(PREFIX, `cannot remove the reserved concurrency of ${fn}; see the output above`);
    }
  }
  console.log(`Unpaused ${stack}`);
}
