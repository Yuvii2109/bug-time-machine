// npm run deploy-web -- [--stack <name>]   (docs/CONTRACTS.md sections 7.4 and 10.4, B-T11b; WebFn stacks: B-T11c)
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { accountGuard, fail, loadEnvLocal, run, stackFrom, stackOutputs } from './guard.ts';

const PREFIX = 'deploy-web';
const NO_WEB_BUCKET = 'the stack has no web bucket; deploy-web works only on btm-live and btm-fixed (WithCdn=true)';
const BUILD_ARGS: readonly string[] = ['run', 'build', '-w', '@btm/web'];

const argv = process.argv.slice(2);

// 1. .env.local and stack
loadEnvLocal(PREFIX);
const stack = stackFrom(argv, PREFIX);

// 2. the build must match a commit
if (run('git', ['status', '--porcelain']) !== '') {
  fail(PREFIX, 'the working tree is not clean; commit or stash your changes first');
}

// 3. the right AWS account, and no AWS_* variables in the shell
accountGuard(PREFIX);

// 4. the three CDN outputs, before any build
let outputs: Record<string, string>;
try {
  outputs = stackOutputs(stack);
} catch {
  fail(PREFIX, NO_WEB_BUCKET);
}
const bucket = outputs['WebBucketName'] ?? '';
const distributionId = outputs['DistributionId'] ?? '';
const webUrl = outputs['WebUrl'] ?? '';
if (bucket === '' && distributionId === '' && webUrl !== '') {
  // a stack without the CDN: WebFn serves the web app, and npm run deploy built it (B-T11c, docs/DEPLOY.md section 13)
  console.log(`Web deployed: ${webUrl} (served by WebFn; npm run deploy already built it)`);
  process.exit(0);
}
if (bucket === '' || distributionId === '' || webUrl === '') fail(PREFIX, NO_WEB_BUCKET);

// 5. the BTM commit; it becomes the episode's release
const sha = run('git', ['rev-parse', 'HEAD']);

// 6. the build; on Windows npm is npm.cmd, which only cmd.exe can start
const onWindows = process.platform === 'win32';
const buildFile = onWindows ? 'cmd.exe' : 'npm';
const buildArgs = onWindows ? ['/d', '/s', '/c', 'npm', ...BUILD_ARGS] : [...BUILD_ARGS];
try {
  execFileSync(buildFile, buildArgs, { stdio: 'inherit', env: { ...process.env, VITE_GIT_SHA: sha } });
} catch {
  fail(PREFIX, 'web build failed (see the output above)');
}

// 7. the upload; index.html again with no-cache, so browsers never ask for deleted assets
const distDir = fileURLToPath(new URL('../apps/web/dist', import.meta.url));
try {
  run('aws', ['s3', 'sync', distDir, `s3://${bucket}`, '--delete', '--profile', 'btm'], true);
  run('aws', [
    's3', 'cp', join(distDir, 'index.html'), `s3://${bucket}/index.html`,
    '--cache-control', 'no-cache', '--content-type', 'text/html; charset=utf-8', '--profile', 'btm',
  ], true);
} catch {
  fail(PREFIX, 'upload failed (see the output above)');
}

// 8. the invalidation
try {
  run('aws', ['cloudfront', 'create-invalidation', '--distribution-id', distributionId, '--paths', '/*', '--profile', 'btm']);
} catch {
  fail(PREFIX, 'invalidation failed (see the output above)');
}

// 9. the page URL
console.log(`Web deployed: ${webUrl}`);
