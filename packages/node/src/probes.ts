import type { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import type { ShadowProbe, WithTimeMachineOptions } from '@btm/shared';
import type { RawDbCall } from './context.ts';

export function runProbes(calls: readonly RawDbCall[], options: WithTimeMachineOptions, doc?: DynamoDBDocumentClient): Promise<ShadowProbe[]> {
  throw new Error('not implemented');
}
