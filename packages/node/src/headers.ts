import { DEFAULT_ALLOWED_HEADERS } from '@btm/shared';
import type { HttpApiEvent } from '@btm/shared';

const DEFAULT_NAMES: readonly string[] = DEFAULT_ALLOWED_HEADERS;

/** A new event with only the allowed headers, no cookies, no __btm, and requestContext.http reduced to method and path. */
export function reduceEvent(event: HttpApiEvent, allowHeaders: readonly string[]): HttpApiEvent {
  const copy = structuredClone(event);
  const allowed = new Set([...DEFAULT_NAMES, ...allowHeaders.map((name) => name.toLowerCase())]);
  const headers: Record<string, string> = {};
  for (const [name, value] of Object.entries(copy.headers)) {
    if (allowed.has(name.toLowerCase())) headers[name] = value;
  }
  copy.headers = headers;
  delete copy.cookies;
  delete copy.__btm;
  const { method, path } = copy.requestContext.http;
  copy.requestContext = { ...copy.requestContext, http: { method, path } };
  return copy;
}
