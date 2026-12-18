import type { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import type { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';

export interface FakeCall { op: string; input: Record<string, unknown> }
export interface FakeDynamo { calls: FakeCall[]; answer: (call: FakeCall) => Record<string, unknown> }

interface FakeArgs { input: Record<string, unknown> }
interface FakeResult { output: Record<string, unknown> }

/** Ends the middleware stack at step initialize (priority low): records the call and answers it without calling next. */
export function attachFakeDynamo(client: DynamoDBClient | DynamoDBDocumentClient): FakeDynamo {
  const fake: FakeDynamo = { calls: [], answer: () => ({}) };
  const middleware = (_next: unknown, context: { commandName?: string }) => (args: FakeArgs): Promise<FakeResult> => {
    const call: FakeCall = { op: (context.commandName ?? '').replace(/Command$/, ''), input: structuredClone(args.input) };
    fake.calls.push(call);
    return Promise.resolve().then(() => ({ output: { ...fake.answer(call), $metadata: {} } }));
  };
  client.middlewareStack.add(middleware as never, { step: 'initialize', name: 'testFakeDynamo', priority: 'low' });
  return fake;
}
