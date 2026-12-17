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

export function runInContext<T>(ctx: InvocationContext, fn: () => Promise<T>): Promise<T> {
  throw new Error('not implemented');
}

export function currentContext(): InvocationContext | undefined {
  throw new Error('not implemented');
}
