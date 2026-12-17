import type { AppHandler, HttpApiEvent, WithTimeMachineOptions } from '@btm/shared';
import { AppError, jsonResult } from '@btm/shared';
import { activeFakeTable } from '../../src/index.ts';

export const HERO_OPTIONS: WithTimeMachineOptions = { app: 'darwaza', captureCodes: ['NO_SUCH_ID'], tables: { AppTable: 'AppTable' } };
export const heroApp: AppHandler = async (event: HttpApiEvent) => {
  const parsed: unknown = event.body === undefined ? null : JSON.parse(event.body);
  if (!isEmailBody(parsed)) throw new AppError('BAD_EMAIL', 400);
  const body = parsed;
  const table = activeFakeTable();
  if (table === null) throw new Error('hero-app runs only inside a replay');
  const row = table.get('AppTable', { pk: `ACCT#${body.email}`, sk: 'ACCOUNT' });
  if (row === null) {
    throw new AppError('NO_SUCH_ID', 404);
  }
  return jsonResult(200, { userId: row.userId ?? null });
};

function isEmailBody(value: unknown): value is { email: string } {
  return typeof value === 'object'
    && value !== null
    && !Array.isArray(value)
    && typeof (value as Record<string, unknown>).email === 'string';
}
