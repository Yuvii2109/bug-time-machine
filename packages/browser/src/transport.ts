import { EPISODE_MIN_INTERVAL_MS, isTraceId } from '@btm/shared';
import type { Deleted, Episode, EpisodeAccepted, Ref, ReportAccepted, TraceId } from '@btm/shared';
import { CLIENT_MESSAGES, errorFromBody } from './errors.ts';
import type { SendResult } from './index.ts';

/** Rule 6 (B10): at most one send per EPISODE_MIN_INTERVAL_MS. */
export function canSend(lastSentAt: number | null, now: number): boolean {
  return lastSentAt === null || now - lastSentAt >= EPISODE_MIN_INTERVAL_MS;
}

function isEpisodeAccepted(value: unknown): value is EpisodeAccepted {
  return typeof value === 'object' && value !== null && (value as Record<string, unknown>).ok === true && isTraceId((value as Record<string, unknown>).ticket);
}

function isDeleted(value: unknown): value is Deleted {
  return typeof value === 'object' && value !== null && typeof (value as Record<string, unknown>).deleted === 'number';
}

function isReportAccepted(value: unknown): value is ReportAccepted {
  return typeof value === 'object' && value !== null && isTraceId((value as Record<string, unknown>).ref);
}

function httpFailure(status: number): SendResult {
  return { ok: false, code: `HTTP_${status}`, message: CLIENT_MESSAGES.HTTP };
}

/** Rule 7 (B10): one POST of the episode as text/plain JSON with keepalive. */
export async function postEpisode(endpoint: string, episode: Episode, fetchFn: typeof fetch): Promise<SendResult> {
  let response: Response;
  let text: string;
  try {
    response = await fetchFn(`${endpoint}/episodes`, {
      method: 'POST',
      headers: { 'content-type': 'text/plain;charset=UTF-8' },
      body: JSON.stringify(episode),
      keepalive: true,
    });
    text = await response.text();
  } catch {
    return { ok: false, code: 'NETWORK', message: CLIENT_MESSAGES.NETWORK };
  }
  if (response.status === 201) {
    let body: unknown;
    try {
      body = JSON.parse(text);
    } catch {
      return httpFailure(response.status);
    }
    return isEpisodeAccepted(body) ? { ok: true, ticket: body.ticket } : httpFailure(response.status);
  }
  const error = errorFromBody(response.status, text);
  return 'code' in error ? { ok: false, code: error.code, message: error.message } : httpFailure(response.status);
}

/** Rule 8 (B11): DELETE the ticket; the Deleted body on 200, else null. */
export async function discardTicket(endpoint: string, ref: Ref, fetchFn: typeof fetch): Promise<Deleted | null> {
  try {
    const response = await fetchFn(`${endpoint}/tickets/${ref}`, { method: 'DELETE' });
    if (response.status !== 200) return null;
    const body: unknown = JSON.parse(await response.text());
    return isDeleted(body) ? { deleted: body.deleted } : null;
  } catch {
    return null;
  }
}

/** B-T18: POST /reports with { traceId }; 201 with valid ref returns body, else null. */
export async function postReport(
  endpoint: string,
  traceId: TraceId,
  fetchFn: typeof fetch,
): Promise<ReportAccepted | null> {
  try {
    const response = await fetchFn(`${endpoint}/reports`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ traceId }),
    });
    if (response.status !== 201) return null;
    const body: unknown = JSON.parse(await response.text());
    return isReportAccepted(body) ? { ref: body.ref } : null;
  } catch {
    return null;
  }
}
