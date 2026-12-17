import { AppError, isTraceId, jsonResult, ticketFromItems } from '@btm/shared';
import type { HttpApiEvent, HttpResult, TraceId } from '@btm/shared';
import { defaultStore } from '../store.ts';
import type { BtmStore } from '../store.ts';

function traceIdOf(event: HttpApiEvent): TraceId {
  const id = event.pathParameters?.id;
  if (!isTraceId(id)) throw new AppError('BAD_ID', 400);
  return id;
}

/** GET /api/btm/tickets/{id} (CONTRACTS 5.3.8). */
export async function getTicket(event: HttpApiEvent, nowEpochMs: number, store?: BtmStore): Promise<HttpResult> {
  const id = traceIdOf(event);
  const ticket = ticketFromItems(await (store ?? defaultStore()).queryTrace(id), Math.floor(nowEpochMs / 1000));
  if (ticket === null) throw new AppError('NO_SUCH_TICKET', 404);
  return { statusCode: 200, headers: { 'content-type': 'application/json; charset=utf-8' }, body: JSON.stringify(ticket) };
}

/** DELETE /api/btm/tickets/{id} (CONTRACTS 5.3.9). */
export async function deleteTicket(event: HttpApiEvent, nowEpochMs: number, store?: BtmStore): Promise<HttpResult> {
  const id = traceIdOf(event);
  const deleted = await (store ?? defaultStore()).deleteTrace(id);
  return jsonResult(200, { deleted });
}
