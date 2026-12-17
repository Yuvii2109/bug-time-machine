import { ERROR_MESSAGES } from './constants.ts';
import type { ErrorCode } from './constants.ts';

export class AppError extends Error {
  readonly code: ErrorCode;
  readonly status: number;
  constructor(code: ErrorCode, status: number) {
    super(ERROR_MESSAGES[code]);
    // A string literal, never new.target.name: esbuild may rename one of the two AppError classes in a bundle.
    this.name = 'AppError';
    this.code = code;
    this.status = status;
  }
}

/** Structural check: also true for Darwaza's own AppError class. Never check it with instanceof in BTM code. */
export function isAppError(err: unknown): err is AppError {
  if (typeof err !== 'object' || err === null) return false;
  const e = err as { name?: unknown; code?: unknown; status?: unknown; message?: unknown };
  return e.name === 'AppError' && typeof e.code === 'string' && typeof e.status === 'number' && typeof e.message === 'string';
}
