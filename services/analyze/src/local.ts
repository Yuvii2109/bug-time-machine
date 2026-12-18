import { readFileSync } from 'node:fs';
import { analyze } from '@btm/causes';
import type { Capsule } from '@btm/shared';
import { formatCausesTable, parseCausesArgs } from './format.ts';

const args = parseCausesArgs(process.argv.slice(2));

if (args === null) {
  console.error('causes: usage: npm run causes -- <capsule.json> [--json]');
  process.exitCode = 2;
} else {
  let capsule: Capsule | undefined;
  try {
    const parsed: unknown = JSON.parse(readFileSync(args.file, 'utf8'));
    // A file whose JSON is not an object (null, an array, a number) is no capsule: the same answer as a bad file.
    if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) capsule = parsed as Capsule;
  } catch {
    // Handled below with the non-object case.
  }

  if (capsule === undefined) {
    console.error(`causes: cannot read ${args.file}`);
    process.exitCode = 2;
  } else {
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
    process.exitCode = 0;
  }
}
