import { EPISODE_MIN_INTERVAL_MS, isTraceId } from '@btm/shared';
import type { Deleted, Episode, EpisodeAccepted, Ref } from '@btm/shared';
import { CLIENT_MESSAGES, errorFromBody } from './errors.ts';
import type { SendResult } from './index.ts';

function parseObject(raw: string): Record<string, unknown> | null {
  try {
    const parsed = JSON.parse(raw) as unknown;
    return typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

export function canSend(lastSentAt: number | null, now: number): boolean {
  return lastSentAt === null || now - lastSentAt >= EPISODE_MIN_INTERVAL_MS;
}

export async function postEpisode(endpoint: string, episode: Episode, fetchFn: typeof fetch): Promise<SendResult> {
  let res: Response;
  try {
    res = await fetchFn(`${endpoint}/episodes`, {
      method: 'POST',
      headers: { 'content-type': 'text/plain;charset=UTF-8' },
      body: JSON.stringify(episode),
      keepalive: true,
    });
  } catch {
    return { ok: false, code: 'NETWORK', message: CLIENT_MESSAGES.NETWORK };
  }

  const text = await res.text();
  if (res.status === 201) {
    const obj = parseObject(text);
    if (obj !== null && obj.ok === true && typeof obj.ticket === 'string' && isTraceId(obj.ticket)) {
      const accepted: EpisodeAccepted = { ok: true, ticket: obj.ticket };
      return accepted;
    }
    return { ok: false, code: 'HTTP_201', message: CLIENT_MESSAGES.HTTP };
  }

  const err = errorFromBody(res.status, text);
  if ('code' in err) {
    return { ok: false, code: err.code, message: err.message };
  }
  return { ok: false, code: `HTTP_${String(res.status)}`, message: CLIENT_MESSAGES.HTTP };
}

export async function discardTicket(endpoint: string, ref: Ref, fetchFn: typeof fetch): Promise<Deleted | null> {
  let res: Response;
  try {
    res = await fetchFn(`${endpoint}/tickets/${ref}`, { method: 'DELETE' });
  } catch {
    return null;
  }

  if (res.status !== 200) return null;
  const obj = parseObject(await res.text());
  if (obj !== null && typeof obj.deleted === 'number') {
    return { deleted: obj.deleted };
  }
  return null;
}
