import { AsyncLocalStorage } from 'node:async_hooks';
import type { CapsuleLogLine, DbOutcome, JsonValue, SpanId, TraceId, WithTimeMachineOptions } from '@btm/shared';
import type { Scrubber } from './scrubber.ts';

export interface RawDbCall {                 // RAW values, in memory for one invocation only
  op: string;                                // "GetItem", "PutItem", ...
  table: string;                             // logical name
  input: { [key: string]: JsonValue };       // DocumentClient input without TableName
  outcome: DbOutcome;
}
export interface InvocationContext {
  traceId: TraceId;
  spanId: SpanId;
  timeEpoch: number;
  tz: string;
  options: WithTimeMachineOptions;
  dbCalls: RawDbCall[];
  logs: CapsuleLogLine[];                    // scrubbed, never raw; filled by BtmFormatter (stretch 0)
  scrubber: Scrubber | null;                 // stretch 0
}

/** The storage object only; each invocation's context lives in its own run (no module-level mutable state). */
const storage = new AsyncLocalStorage<InvocationContext>();

export function runInContext<T>(ctx: InvocationContext, fn: () => Promise<T>): Promise<T> {
  return storage.run(ctx, fn);
}

export function currentContext(): InvocationContext | undefined {
  return storage.getStore();
}
