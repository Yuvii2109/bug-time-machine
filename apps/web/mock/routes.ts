/// <reference types="node" />
import { EPISODE_MAX_BYTES, ERROR_MESSAGES, HEADER_CACHE, HEADER_REF, HEADER_STATUS, TRACE_ID_RE } from '@btm/shared';
import type { ApiCrash, CauseReport, Episode, JsonValue, Ticket } from '@btm/shared';

export interface MockFixtures { ticket: Ticket; report: CauseReport; episode: Episode }
export interface MockState { deleted: boolean; analysed: boolean; episode: Episode }
export interface MockRequest { method: string; path: string; headers: Record<string, string | undefined>; body: string }
export interface MockReply { status: number; headers: Record<string, string>; body: JsonValue; delayMs: number }
export interface UpstreamReply { status: number; headers: Record<string, string>; body: string }

export const HERO_REF = '4bf92f3577b34da6a3ce929d0e0e4736';
export const DARWAZA_LOCAL_ORIGIN = 'http://127.0.0.1:8780';

type ErrorCode = keyof typeof ERROR_MESSAGES;

const JSON_TYPE = 'application/json; charset=utf-8';
const CRASH: ApiCrash = { message: 'Something went wrong', ref: HERO_REF };
const TICKET_PATH_RE = /^\/api\/btm\/tickets\/([^/]*)$/;
const ANALYZE_PATH_RE = /^\/api\/btm\/tickets\/([^/]*)\/analyze$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

// JSON.parse into unknown; undefined when the text is not JSON.
function parseJson(text: string): unknown {
  try {
    const value: unknown = JSON.parse(text);
    return value;
  } catch {
    return undefined;
  }
}

function stringField(text: string, field: string): string | null {
  const value = parseJson(text);
  return isRecord(value) && typeof value[field] === 'string' ? value[field] : null;
}

function reply(status: number, body: JsonValue, extra: Record<string, string> = {}, delayMs = 0): MockReply {
  return { status, headers: { 'content-type': JSON_TYPE, ...extra }, body, delayMs };
}

function errorReply(status: number, code: ErrorCode): MockReply {
  return reply(status, { code, message: ERROR_MESSAGES[code] });
}

export function createMockState(fixtures: MockFixtures): MockState {
  return { deleted: false, analysed: false, episode: fixtures.episode };
}

// Fixture objects are typed interfaces; they are JSON data (CONTRACTS 8.2 to 8.4).
function asJson(value: object): JsonValue {
  return value as unknown as JsonValue;
}

function postEpisode(state: MockState, body: string): MockReply {
  if (new TextEncoder().encode(body).length > EPISODE_MAX_BYTES) return errorReply(413, 'TOO_LARGE');
  const parsed = parseJson(body);
  if (parsed === undefined) return errorReply(400, 'BAD_JSON');
  if (!isRecord(parsed) || parsed.v !== 1 || typeof parsed.traceId !== 'string' || !TRACE_ID_RE.test(parsed.traceId)) {
    return errorReply(400, 'BAD_EPISODE');
  }
  if (parsed.traceId !== HERO_REF || state.deleted) return errorReply(404, 'NO_SUCH_TICKET');
  state.episode = parsed as unknown as Episode;
  return reply(201, { ok: true, ticket: parsed.traceId });
}

function getTicket(state: MockState, fixtures: MockFixtures, id: string): MockReply {
  if (!TRACE_ID_RE.test(id)) return errorReply(400, 'BAD_ID');
  if (id !== HERO_REF || state.deleted) return errorReply(404, 'NO_SUCH_TICKET');
  return reply(200, asJson({ ...fixtures.ticket, episode: state.episode, analysis: state.analysed ? fixtures.report : null }));
}

function deleteTicket(state: MockState, id: string): MockReply {
  if (!TRACE_ID_RE.test(id)) return errorReply(400, 'BAD_ID');
  if (id === HERO_REF && !state.deleted) {
    state.deleted = true;
    return reply(200, { deleted: 3 });
  }
  return reply(200, { deleted: 0 });
}

function analyzeTicket(state: MockState, fixtures: MockFixtures, id: string): MockReply {
  if (!TRACE_ID_RE.test(id)) return errorReply(400, 'BAD_ID');
  if (id !== HERO_REF || state.deleted) return errorReply(404, 'NO_SUCH_TICKET');
  if (!state.analysed) {
    state.analysed = true;
    return reply(200, asJson(fixtures.report), { [HEADER_CACHE]: 'miss' }, 1500);
  }
  return reply(200, asJson(fixtures.report), { [HEADER_CACHE]: 'hit' });
}

function postReportRoute(body: string): MockReply {
  const parsed = parseJson(body);
  if (parsed === undefined) return errorReply(400, 'BAD_JSON');
  if (!isRecord(parsed) || typeof parsed.traceId !== 'string' || !TRACE_ID_RE.test(parsed.traceId)) {
    return errorReply(400, 'BAD_ID');
  }
  return reply(201, { ref: HERO_REF });
}

// Answers /api/btm/* only; /api/app/* is forwarded by server.ts and falls through to 404 here.
export function mockAnswer(state: MockState, fixtures: MockFixtures, req: MockRequest, nowEpochMs: number): MockReply {
  const { method, path } = req;
  if (method === 'POST' && path === '/api/btm/episodes') return postEpisode(state, req.body);
  if (method === 'POST' && path === '/api/btm/reports') return postReportRoute(req.body);
  const ticketId = TICKET_PATH_RE.exec(path)?.[1];
  if (ticketId !== undefined && method === 'GET') return getTicket(state, fixtures, ticketId);
  if (ticketId !== undefined && method === 'DELETE') return deleteTicket(state, ticketId);
  const analyzeId = ANALYZE_PATH_RE.exec(path)?.[1];
  if (analyzeId !== undefined && method === 'POST') return analyzeTicket(state, fixtures, analyzeId);
  if (method === 'GET' && path === '/api/btm/playground') {
    return reply(200, {
      v: 1,
      cards: [
        {
          bug: 1,
          title: "#1 Capital letters in the email: 'No account'",
          ticketId: HERO_REF,
          tryIt: 'Sign up as test.user@example.com, then sign in as Test.User@Example.com.',
        },
      ],
    });
  }
  return errorReply(404, 'NOT_FOUND');
}

export function isAppPath(path: string): boolean {
  return path.startsWith('/api/app/');
}

// Adds the x-btm-* headers a deployed AppFn would add. Never changes `upstream`.
export function decorateAppReply(req: MockRequest, upstream: UpstreamReply): UpstreamReply {
  const out: UpstreamReply = { status: upstream.status, headers: { ...upstream.headers }, body: upstream.body };
  const code = stringField(upstream.body, 'code');
  if (upstream.status === 500) {
    out.body = JSON.stringify(CRASH);
    out.headers[HEADER_REF] = HERO_REF;
  } else if (req.method === 'POST' && req.path === '/api/app/signin' && upstream.status === 404 && code === 'NO_SUCH_ID') {
    const email = stringField(req.body, 'email');
    if (email === 'quota@example.com') out.headers[HEADER_STATUS] = 'quota';
    else if (email === 'notstored@example.com') out.headers[HEADER_STATUS] = 'not-stored';
    else out.headers[HEADER_REF] = HERO_REF;
  } else if (req.method === 'POST' && req.path === '/api/app/signup' && upstream.status === 400 && code === 'DISPOSABLE_EMAIL') {
    out.headers[HEADER_REF] = HERO_REF;
  }
  return out;
}
