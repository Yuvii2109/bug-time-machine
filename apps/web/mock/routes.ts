/// <reference types="node" />
import { ERROR_MESSAGES, HEADER_REF, HEADER_STATUS } from '@btm/shared';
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

export function mockAnswer(state: MockState, fixtures: MockFixtures, req: MockRequest, nowEpochMs: number): MockReply {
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
