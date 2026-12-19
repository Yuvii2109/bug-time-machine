// npm run deploy -- [--stack <name>] [--mode event|judging|paused] [--cdn]   (docs/CONTRACTS.md section 7.4; --cdn and
// WebFn: docs/DEPLOY.md section 13)
import { existsSync } from 'node:fs';
import { buildWeb, writeWebEntry } from './embed-web.ts';
import { accountGuard, argValue, fail, hasFlag, loadEnvLocal, run, stackFrom } from './guard.ts';

const PREFIX = 'deploy';
const MODES: readonly string[] = ['event', 'judging', 'paused'];
const CDN_STACKS: readonly string[] = ['btm-live', 'btm-fixed'];

const argv = process.argv.slice(2);

// 1. .env.local, stack, mode and CDN; CloudFront needs a verified account, so it is opt-in (docs/DEPLOY.md section 13)
loadEnvLocal(PREFIX);
const stack = stackFrom(argv, PREFIX);
const mode = argValue(argv, '--mode') ?? 'event';
if (!MODES.includes(mode)) fail(PREFIX, `unknown mode "${mode}"; use event, judging or paused`);
const withCdn = CDN_STACKS.includes(stack) && hasFlag(argv, '--cdn');

// 2. the Darwaza submodule is checked out, and neither tree has local changes
if (!existsSync('darwaza/package.json')) {
  fail(PREFIX, 'the darwaza submodule is not checked out; run git submodule update --init');
}
const btmChanges = run('git', ['status', '--porcelain', '--ignore-submodules=all']);
const darwazaChanges = run('git', ['-C', 'darwaza', 'status', '--porcelain']);
if (btmChanges !== '' || darwazaChanges !== '') {
  fail(PREFIX, 'the working tree is not clean; commit or stash your changes first');
}

// 3. and 4. the right AWS account, and no AWS_* variables in the shell
accountGuard(PREFIX);

// 5. the two commits, the web app embedded in WebFn's entry (sam build bundles every function, so every stack needs
//    it), then the build
const btmSha = run('git', ['rev-parse', 'HEAD']);
const darwazaSha = run('git', ['-C', 'darwaza', 'rev-parse', 'HEAD']);
try {
  buildWeb(btmSha);
} catch {
  fail(PREFIX, 'web build failed (see the output above)');
}
try {
  writeWebEntry();
} catch {
  fail(PREFIX, 'cannot embed apps/web/dist in services/btm-api/src/web-entry-gen.ts');
}
try {
  run('sam', ['build', '--build-in-source'], true);
} catch {
  fail(PREFIX, 'sam build failed (see the output above)');
}

// 6. the deploy; GitSha is Darwaza's commit, so permalinks point at the Darwaza repo
const overrides = [
  `GitSha=${darwazaSha}`,
  `Mode=${mode}`,
  `WithCdn=${withCdn ? 'true' : 'false'}`,
];
const modelId = process.env['BEDROCK_MODEL_ID'] ?? '';
if (modelId !== '') overrides.push(`BedrockModelId=${modelId}`);
if (stack === 'btm-live') {
  for (const i of [1, 2, 3]) {
    const email = process.env[`ALARM_EMAIL_${i}`] ?? '';
    if (email !== '') overrides.push(`AlarmEmail${i}=${email}`);
  }
}
try {
  run('sam', ['deploy', '--stack-name', stack, '--no-fail-on-empty-changeset', '--parameter-overrides', ...overrides], true);
} catch {
  fail(PREFIX, 'sam deploy failed (see the output above)');
}

// 7. the BTM commit that was deployed
console.log(`Deployed ${stack} at ${btmSha}`);
