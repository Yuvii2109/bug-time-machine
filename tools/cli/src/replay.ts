import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { formatReplayLine, runReplay } from '@btm/replay';
import { TRACE_ID_RE } from '@btm/shared';
import type { HttpApiEvent, Ref, ReplayBlock } from '@btm/shared';

export async function replay(ref: Ref, repoRoot: string): Promise<number> {
  if (!TRACE_ID_RE.test(ref)) {
    console.error(`replay: ${ref} is not a ticket id (32 lowercase hex characters)`);
    return 2;
  }

  const eventPath = join(repoRoot, 'events', `${ref}.json`);
  if (!existsSync(eventPath)) {
    console.error(`replay: events/${ref}.json not found. Run: npm run btm -- pull ${ref}`);
    return 2;
  }

  process.env.BTM_REPLAY_ALLOWED = 'true';
  process.env.AWS_ENDPOINT_URL_DYNAMODB = 'http://127.0.0.1:9';
  process.env.AWS_REGION = 'ap-southeast-2';
  process.env.AWS_ACCESS_KEY_ID = 'replay';
  process.env.AWS_SECRET_ACCESS_KEY = 'replay';

  const { app, btmOptions } = await import('@btm/darwaza-btm');

  const raw = JSON.parse(readFileSync(eventPath, 'utf8')) as HttpApiEvent & { __btm: ReplayBlock };
  const { __btm: block, ...event } = raw;

  console.log(`Replaying ${ref}: ${event.routeKey} at ${new Date(block.instant.timeEpoch).toISOString()} (TZ ${block.instant.tz})`);

  const outcome = await runReplay({ app, btmOptions }, event, block);
  if (outcome.kind === 'failure' || outcome.kind === 'pass') {
    console.log(`Response: ${String(outcome.response.statusCode)} ${outcome.response.body ?? ''}`);
    for (const assumption of outcome.assumptions) {
      console.log(`Assumed: ${assumption}`);
    }
  }

  console.log(formatReplayLine(outcome, block.signature));

  if (outcome.kind === 'failure' && outcome.signature === block.signature) return 0;
  if (outcome.kind === 'failure' || outcome.kind === 'pass') return 1;
  return 4;
}
