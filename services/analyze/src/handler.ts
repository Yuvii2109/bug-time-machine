import { AppError, appErrorResult } from '@btm/shared';
import type { LambdaHandler } from '@btm/shared';

/** Placeholder until A-T06: every request gets 404 NOT_FOUND. It never throws. */
export const handler: LambdaHandler = () => Promise.resolve(appErrorResult(new AppError('NOT_FOUND', 404)));
