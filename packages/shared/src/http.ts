import type { AppError } from './errors.ts';
import type { HttpApiEvent, HttpResult, JsonValue, Ref } from './types.ts';

export function jsonResult(statusCode: number, body: JsonValue, headers?: Record<string, string>): HttpResult {
  throw new Error('not implemented');
}

export function appErrorResult(err: AppError, headers?: Record<string, string>): HttpResult {
  throw new Error('not implemented');
}

export function crashResult(ref: Ref | null, headers?: Record<string, string>): HttpResult {
  throw new Error('not implemented');
}

export function readJsonBody(event: HttpApiEvent, maxBytes: number): JsonValue | null {
  throw new Error('not implemented');
}
