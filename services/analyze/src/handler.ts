import { safeHandler } from '@btm/node';
import { AppError } from '@btm/shared';
import type { AppHandler, LambdaHandler } from '@btm/shared';

const inner: AppHandler = async () => {
  throw new AppError('NOT_FOUND', 404);
};

export const handler: LambdaHandler = safeHandler('AnalyzeFn', inner);
