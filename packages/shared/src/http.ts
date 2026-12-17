import { AppError } from './errors.ts';
import type { HttpApiEvent, HttpResult, JsonValue, Ref } from './types.ts';

const JSON_CONTENT_TYPE = 'application/json; charset=utf-8';

export function jsonResult(statusCode: number, body: JsonValue, headers?: Record<string, string>): HttpResult {
  return { statusCode, headers: { 'content-type': JSON_CONTENT_TYPE, ...headers }, body: JSON.stringify(body) };
}

export function appErrorResult(err: AppError, headers?: Record<string, string>): HttpResult {
  return jsonResult(err.status, { code: err.code, message: err.message }, headers);
}

export function crashResult(ref: Ref | null, headers?: Record<string, string>): HttpResult {
  const body: JsonValue = ref === null ? { message: 'Something went wrong' } : { message: 'Something went wrong', ref };
  return jsonResult(500, body, headers);
}

export function readJsonBody(event: HttpApiEvent, maxBytes: number): JsonValue | null {
  const raw = event.body;
  if (raw === undefined || raw === '') return null;
  let text = raw;
  let byteLength: number;
  if (event.isBase64Encoded) {
    let bytes: Uint8Array;
    try {
      bytes = Uint8Array.from(atob(raw), (ch) => ch.charCodeAt(0));
    } catch {
      throw new AppError('BAD_JSON', 400);
    }
    byteLength = bytes.length;
    text = new TextDecoder().decode(bytes);
  } else {
    byteLength = new TextEncoder().encode(raw).length;
  }
  if (byteLength > maxBytes) throw new AppError('TOO_LARGE', 413);
  try {
    return JSON.parse(text) as JsonValue;
  } catch {
    throw new AppError('BAD_JSON', 400);
  }
}
