import { readFileSync } from 'node:fs';
import { analyze } from '@btm/causes';
import type { Capsule } from '@btm/shared';
import { formatCausesTable, parseCausesArgs } from './format.ts';

const args = parseCausesArgs(process.argv.slice(2));

if (args === null) {
  console.error('causes: usage: npm run causes -- <capsule.json> [--json]');
  process.exitCode = 2;
} else {
  let capsule: Capsule | null = null;
  try {
    capsule = JSON.parse(readFileSync(args.file, 'utf8')) as Capsule;
  } catch {
    console.error(`causes: cannot read ${args.file}`);
    process.exitCode = 2;
  }

  if (capsule !== null) {
    process.env.BTM_REPLAY_ALLOWED = 'true';
    process.env.AWS_ENDPOINT_URL_DYNAMODB = 'http://127.0.0.1:9';
    process.env.AWS_REGION = 'ap-southeast-2';
    process.env.AWS_ACCESS_KEY_ID = 'replay';
    process.env.AWS_SECRET_ACCESS_KEY = 'replay';

    const { app, btmOptions } = await import('@btm/darwaza-btm');
    const report = await analyze(
      capsule,
      { app, btmOptions },
      { analyzerSha: capsule.gitSha, nowIso: () => new Date().toISOString() },
    );

    if (args.json) {
      process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
    } else {
      process.stdout.write(`${formatCausesTable(report).join('\n')}\n`);
    }
  }
}
