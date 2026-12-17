import type { ErrorCode } from './constants.ts';

export class AppError extends Error {
  readonly code: ErrorCode;
  readonly status: number;
  constructor(code: ErrorCode, status: number) {
    super('not implemented');
    this.code = code;
    this.status = status;
    throw new Error('not implemented');
  }
}

export function isAppError(err: unknown): err is AppError {
  throw new Error('not implemented');
}
