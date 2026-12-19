import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { eventFromCapsule, replayBlockOf } from '@btm/replay';
import type { Capsule, Ref } from '@btm/shared';

function errorCodeOf(status: number, bodyText: string): string {
  try {
    const parsed = JSON.parse(bodyText) as unknown;
    if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
      const code = (parsed as Record<string, unknown>).code;
      if (typeof code === 'string') return code;
    }
  } catch {
    // Fall through to HTTP_<status>.
  }
  return `HTTP_${String(status)}`;
}

export async function pull(
  ref: Ref,
  api: string,
  repoRoot: string,
  fetchFn: typeof fetch = fetch,
): Promise<number> {
  const url = `${api}/api/btm/tickets/${ref}`;
  let res: Response;
  let text: string;
  try {
    res = await fetchFn(url);
    text = await res.text();
  } catch (err: unknown) {
    const name = err instanceof Error ? err.name : 'Error';
    console.error(`pull: could not reach ${url} (${name})`);
    return 3;
  }

  if (res.status !== 200) {
    console.error(`pull: GET ${url} returned ${String(res.status)} ${errorCodeOf(res.status, text)}`);
    return 3;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(text) as unknown;
  } catch {
    console.error(`pull: GET ${url} returned 200 BAD_TICKET`);
    return 3;
  }
  if (
    typeof parsed !== 'object' ||
    parsed === null ||
    Array.isArray(parsed) ||
    typeof (parsed as Record<string, unknown>).capsule !== 'object' ||
    (parsed as Record<string, unknown>).capsule === null
  ) {
    console.error(`pull: GET ${url} returned 200 BAD_TICKET`);
    return 3;
  }

  const capsule = (parsed as { capsule: Capsule }).capsule;
  const event = {
    ...eventFromCapsule(capsule),
    __btm: replayBlockOf(capsule),
  };

  mkdirSync(join(repoRoot, 'events'), { recursive: true });
  writeFileSync(join(repoRoot, 'events', `${ref}.json`), `${JSON.stringify(event, null, 2)}\n`, 'utf8');
  mkdirSync(join(repoRoot, '.btm'), { recursive: true });
  writeFileSync(join(repoRoot, '.btm', `${ref}.ticket.json`), `${JSON.stringify(parsed, null, 2)}\n`, 'utf8');

  const n = capsule.dbTape.length;
  const p = capsule.probes.length;
  const codeSuffix = capsule.response.code !== null ? ` ${capsule.response.code}` : '';
  console.log(`Pulled ${ref} (${capsule.request.routeKey}, ${String(capsule.response.statusCode)}${codeSuffix})`);
  console.log(
    `Wrote events/${ref}.json: ${String(n)} DB call${n === 1 ? '' : 's'}, ${String(p)} probe${p === 1 ? '' : 's'}, instant ${new Date(capsule.instant.timeEpoch).toISOString()}, TZ ${capsule.instant.tz}`,
  );
  console.log(`Replay in plain Node:   npm run btm -- replay ${ref}`);
  console.log(
    `Replay in Lambda (Mac): sam build --build-in-source && sam local invoke AppFn -e events/${ref}.json --env-vars replay.env.json`,
  );
  return 0;
}
