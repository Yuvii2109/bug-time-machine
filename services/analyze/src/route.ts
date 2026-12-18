import type { AppHandler, BedrockWording, Capsule, CauseReport, Item, TraceId } from '@btm/shared';
import { AppError, HEADER_CACHE, isTraceId, ticketFromItems } from '@btm/shared';

export interface AnalyzeDeps {
  loadTraceItems: (traceId: TraceId) => Promise<Item[]>;
  putAnalysis: (report: CauseReport, expiresAt: number, nowEpochMs: number) => Promise<void>;
  takeDailySlot: (kind: 'analyses', nowEpochMs: number) => Promise<boolean>;
  runAnalysis: (capsule: Capsule) => Promise<CauseReport>;
  word: ((report: CauseReport) => Promise<BedrockWording>) | null;
  nowEpochMs: () => number;
}

export function createAnalyzeHandler(deps: AnalyzeDeps): AppHandler {
  return async (event) => {
    if (event.routeKey !== 'POST /api/btm/tickets/{id}/analyze') {
      throw new AppError('NOT_FOUND', 404);
    }

    const id = event.pathParameters?.id;
    if (!isTraceId(id)) throw new AppError('BAD_ID', 400);

    const now = deps.nowEpochMs();
    const items = await deps.loadTraceItems(id);
    const ticket = ticketFromItems(items, Math.floor(now / 1000));
    if (ticket === null) throw new AppError('NO_SUCH_TICKET', 404);

    if (ticket.analysis !== null) {
      return resultOf(ticket.analysis, 'hit');
    }

    if (!(await deps.takeDailySlot('analyses', now))) {
      throw new AppError('DEMO_QUOTA', 429);
    }

    let report = await deps.runAnalysis(ticket.capsule);
    if (deps.word !== null && report.verdict === 'reproduced') {
      report = { ...report, wording: await deps.word(report) };
    }
    await deps.putAnalysis(report, ticket.capsule.expiresAt, now);
    return resultOf(report, 'miss');
  };
}

function resultOf(report: CauseReport, cache: 'hit' | 'miss') {
  return {
    statusCode: 200,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      [HEADER_CACHE]: cache,
    },
    body: JSON.stringify(report),
  };
}
