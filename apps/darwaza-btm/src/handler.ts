import { app } from '@darwaza/api';
import { ddb } from '@darwaza/api/db';
import { instrumentDynamo, withTimeMachine } from '@btm/node';
import type { LambdaHandler } from '@btm/shared';
import { btmOptions } from './btm-options.ts';

instrumentDynamo(ddb, btmOptions.tables);

export { app, btmOptions };
export const handler: LambdaHandler = withTimeMachine(app, btmOptions);
