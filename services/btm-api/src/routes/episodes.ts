import { AppError, EPISODE_MAX_BYTES, EPISODE_MAX_STEPS, FLAG_CODE_RE, isSpanId, isTraceId, jsonResult, readJsonBody, ticketFromItems } from '@btm/shared';
import type { Episode, HttpApiEvent, HttpResult } from '@btm/shared';
import { defaultStore } from '../store.ts';
import type { BtmStore } from '../store.ts';

type Obj = Record<string, unknown>;

const FINGERPRINT_KEYS = new Set([
  'v', 'kind', 'graphemes', 'codePoints', 'utf16', 'utf8Bytes', 'letters', 'capitals', 'digits', 'casePattern', 'shape',
  'leadingSpaces', 'trailingSpaces', 'innerSpaces', 'nbsp', 'zeroWidth', 'scripts', 'mixedScript', 'normalization',
  'maxCodePoint', 'codePointClass', 'commas', 'dots', 'grouping', 'numberResult', 'parseFloatResult',
]);

/** A non-null, non-array object whose sorted key list equals `keys` (given sorted). */
function shaped(value: unknown, keys: readonly string[]): value is Obj {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const own = Object.keys(value).sort();
  return own.length === keys.length && own.every((key, i) => key === keys[i]);
}

function num(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function str(value: unknown): value is string {
  return typeof value === 'string';
}

function strOrNull(value: unknown): boolean {
  return value === null || typeof value === 'string';
}

function isTarget(value: unknown): boolean {
  return shaped(value, ['label', 'name', 'role', 'testId']) && str(value.role) && str(value.label) && strOrNull(value.name) && strOrNull(value.testId);
}

function isFingerprint(value: unknown): boolean {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const fp = value as Obj;
  if (fp.v !== 1) return false;
  return Object.entries(fp).every(
    ([key, v]) => FINGERPRINT_KEYS.has(key) && (str(v) || num(v) || typeof v === 'boolean' || (Array.isArray(v) && v.every(str))),
  );
}

function isRequestStep(s: unknown): boolean {
  return (
    shaped(s, ['kind', 'method', 'ms', 'ref', 'route', 'spanId', 'status', 't']) &&
    s.kind === 'request' && num(s.t) && str(s.method) && str(s.route) && num(s.status) && num(s.ms) && isSpanId(s.spanId) &&
    (s.ref === null || isTraceId(s.ref))
  );
}

function isReportStep(s: unknown): boolean {
  return shaped(s, ['kind', 't']) && s.kind === 'report' && num(s.t);
}

function isStep(s: unknown): boolean {
  if (typeof s !== 'object' || s === null || Array.isArray(s)) return false;
  switch ((s as Obj).kind) {
    case 'nav':
      return shaped(s, ['kind', 'route', 't']) && num(s.t) && str(s.route);
    case 'click':
      return shaped(s, ['kind', 't', 'target']) && num(s.t) && isTarget(s.target);
    case 'input':
      return (
        shaped(s, ['edits', 'fp', 'kind', 'pasted', 'secret', 't', 'target']) &&
        num(s.t) && isTarget(s.target) && (s.secret === 'filled' || s.secret === 'empty' || s.secret === null) &&
        (s.secret === null ? isFingerprint(s.fp) : s.fp === null) && num(s.pasted) && num(s.edits)
      );
    case 'request':
      return isRequestStep(s);
    case 'flag':
      return shaped(s, ['code', 'kind', 't']) && num(s.t) && str(s.code) && FLAG_CODE_RE.test(s.code);
    case 'report':
      return isReportStep(s);
    default:
      return false;
  }
}

/** CONTRACTS 4.9: the exact Episode shape; unknown or missing keys anywhere make it false. */
export function isEpisode(value: unknown): value is Episode {
  if (!shaped(value, ['app', 'env', 'release', 'steps', 'tabId', 'traceId', 'trigger', 'v'])) return false;
  const { env, steps } = value;
  return (
    value.v === 1 && str(value.app) && value.app !== '' && str(value.release) && value.release !== '' &&
    str(value.tabId) && /^[0-9a-f]{16}$/.test(value.tabId) && isTraceId(value.traceId) &&
    (isRequestStep(value.trigger) || isReportStep(value.trigger)) &&
    Array.isArray(steps) && steps.length <= EPISODE_MAX_STEPS && steps.every(isStep) &&
    shaped(env, ['lang', 'tz', 'viewport']) && str(env.lang) && str(env.tz) &&
    shaped(env.viewport, ['h', 'w']) && num(env.viewport.w) && num(env.viewport.h)
  );
}

/** POST /api/btm/episodes (CONTRACTS 5.3.7). */
export async function postEpisode(event: HttpApiEvent, nowEpochMs: number, store?: BtmStore): Promise<HttpResult> {
  const body = readJsonBody(event, EPISODE_MAX_BYTES);
  if (!isEpisode(body) || (body.trigger.kind === 'request' && body.trigger.ref !== body.traceId)) throw new AppError('BAD_EPISODE', 400);
  const s = store ?? defaultStore();
  const ticket = ticketFromItems(await s.queryTrace(body.traceId), Math.floor(nowEpochMs / 1000));
  if (ticket === null) throw new AppError('NO_SUCH_TICKET', 404);
  if (!(await s.takeSlot('episodes', nowEpochMs))) throw new AppError('DEMO_QUOTA', 429);
  await s.putEpisode(body.traceId, body, ticket.capsule.expiresAt, nowEpochMs);
  return jsonResult(201, { ok: true, ticket: body.traceId });
}
