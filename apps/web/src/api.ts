import { CLIENT_MESSAGES, errorFromBody } from '@btm/browser';
import { ERROR_MESSAGES, HEADER_REF, HEADER_STATUS, isTraceId } from '@btm/shared';
import type { ApiCrash, ApiError, CauseReport, Deleted, ErrorCode, Playground, Ref, Ticket, TraceId } from '@btm/shared';

export type ApiResult<T> =
  | { ok: true; status: number; data: T; ref: Ref | null }
  | { ok: false; status: number; error: ApiError | ApiCrash; ref: Ref | null; quota: boolean };

export function resultOf<T>(
  status: number,
  refHeader: string | null,
  statusHeader: string | null,
  bodyText: string,
): ApiResult<T> {
  if (status === 0) {
    return {
      ok: false,
      status: 0,
      error: { code: 'NETWORK', message: CLIENT_MESSAGES.NETWORK },
      ref: null,
      quota: false,
    };
  }
  const ref: Ref | null = refHeader !== null && isTraceId(refHeader) ? refHeader : null;
  const quota = statusHeader === 'quota';
  if (status >= 200 && status <= 299) {
    try {
      const data = JSON.parse(bodyText) as T;
      return { ok: true, status, data, ref };
    } catch {
      return {
        ok: false,
        status,
        error: { code: `HTTP_${String(status)}`, message: CLIENT_MESSAGES.HTTP },
        ref,
        quota,
      };
    }
  }
  return {
    ok: false,
    status,
    error: errorFromBody(status, bodyText),
    ref,
    quota,
  };
}

export function messageOf(error: ApiError | ApiCrash): string {
  if ('code' in error) {
    if (Object.hasOwn(ERROR_MESSAGES, error.code)) {
      return ERROR_MESSAGES[error.code as ErrorCode];
    }
    if (
      error.code === 'TOO_SOON' ||
      error.code === 'NETWORK' ||
      error.code === 'RATE_LIMITED' ||
      error.code.startsWith('HTTP_')
    ) {
      return error.message;
    }
    return CLIENT_MESSAGES.HTTP;
  }
  return error.ref !== undefined ? `Something went wrong. Reference: ${error.ref}` : 'Something went wrong.';
}

export async function apiRequest<T>(
  method: 'GET' | 'POST' | 'DELETE',
  path: string,
  body?: unknown,
): Promise<ApiResult<T>> {
  const init: RequestInit =
    body === undefined
      ? { method }
      : {
          method,
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(body),
        };
  try {
    const res = await fetch(path, init);
    return resultOf<T>(res.status, res.headers.get(HEADER_REF), res.headers.get(HEADER_STATUS), await res.text());
  } catch {
    return resultOf<T>(0, null, null, '');
  }
}

export function getTicket(id: TraceId): Promise<ApiResult<Ticket>> {
  return apiRequest<Ticket>('GET', '/api/btm/tickets/' + id);
}

export function analyzeTicket(id: TraceId): Promise<ApiResult<CauseReport>> {
  return apiRequest<CauseReport>('POST', '/api/btm/tickets/' + id + '/analyze');
}

export function deleteTicket(id: TraceId): Promise<ApiResult<Deleted>> {
  return apiRequest<Deleted>('DELETE', '/api/btm/tickets/' + id);
}

export function getPlayground(): Promise<ApiResult<Playground>> {
  return apiRequest<Playground>('GET', '/api/btm/playground');
}
