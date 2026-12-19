import { safeHandler } from '@btm/node';
import { AppError } from '@btm/shared';
import type { HttpApiEvent, HttpResult, RouteKey } from '@btm/shared';
import { postEpisode } from './routes/episodes.ts';
import { getPlayground } from './routes/playground.ts';
import { postReport } from './routes/reports.ts';
import { deleteTicket, getTicket } from './routes/tickets.ts';

export const ROUTES: Record<RouteKey, (event: HttpApiEvent) => Promise<HttpResult>> = {
  'POST /api/btm/episodes': (event) => postEpisode(event, Date.now()),
  'GET /api/btm/tickets/{id}': (event) => getTicket(event, Date.now()),
  'DELETE /api/btm/tickets/{id}': (event) => deleteTicket(event, Date.now()),
  'POST /api/btm/reports': (event) => postReport(event, Date.now()),
  'GET /api/btm/playground': (event) => getPlayground(event),
};

function inner(event: HttpApiEvent): Promise<HttpResult> {
  const route = Object.hasOwn(ROUTES, event.routeKey) ? ROUTES[event.routeKey] : undefined;
  if (route === undefined) throw new AppError('NOT_FOUND', 404);
  return route(event);
}

/** BtmApiFn: routes by event.routeKey; an AppError becomes its 4xx body, anything else the 500 body (CONTRACTS 5.0 rule 9). */
export const handler = safeHandler('BtmApiFn', inner);
