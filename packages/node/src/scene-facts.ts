import type { JsonValue, SceneFacts, ShadowProbe, WithTimeMachineOptions } from '@btm/shared';
import type { RawDbCall } from './context.ts';

export function sceneFactsOf(body: JsonValue | null, options: WithTimeMachineOptions, calls: readonly RawDbCall[], probes: readonly ShadowProbe[]): Record<string, SceneFacts> {
  throw new Error('not implemented');
}
