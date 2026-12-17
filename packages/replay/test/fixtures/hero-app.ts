import type { AppHandler, HttpApiEvent, WithTimeMachineOptions } from '@btm/shared';
import { AppError, jsonResult } from '@btm/shared';
import { activeFakeTable } from '../../src/index.ts';

export const HERO_OPTIONS: WithTimeMachineOptions = {
  app: 'darwaza',
  captureCodes: ['NO_SUCH_ID'],
  tables: { AppTable: 'AppTable' },
};

export const heroApp: AppHandler = async (event: HttpApiEvent) => {
  const parsed: unknown = event.body === undefined ? null : JSON.parse(event.body);
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed) || typeof parsed.email !== 'string') {
    throw new AppError('BAD_EMAIL', 400);
  }
  const table = activeFakeTable();
  if (table === null) throw new Error('hero-app runs only inside a replay');
  const row = table.get('AppTable', { pk: `ACCT#${parsed.email}`, sk: 'ACCOUNT' });
  if (row === null) {
    throw new AppError('NO_SUCH_ID', 404);
  }
  return jsonResult(200, { userId: row.userId ?? null });
};
