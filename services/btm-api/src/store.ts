import { DeleteCommand, GetCommand, PutCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';
import type { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import { btmDocumentClient, takeDailySlot } from '@btm/node';
import { isTraceId } from '@btm/shared';
import type { Episode, Item, PlaygroundCard, TraceId } from '@btm/shared';

export interface BtmStore {
  queryTrace(traceId: TraceId): Promise<Item[]>;
  putEpisode(traceId: TraceId, episode: Episode, expiresAt: number, nowEpochMs: number): Promise<void>;
  deleteTrace(traceId: TraceId): Promise<number>;
  isPinned(traceId: TraceId): Promise<boolean>;
  listPins(): Promise<PlaygroundCard[]>;
  takeSlot(kind: 'episodes', nowEpochMs: number): Promise<boolean>;
}

/** BtmTable reads and writes of CONTRACTS 6.4 (AP11 to AP13). */
export function makeStore(doc: DynamoDBDocumentClient, tableName: string): BtmStore {
  async function queryAll(traceId: TraceId, projection?: string): Promise<Item[]> {
    const items: Item[] = [];
    let startKey: Record<string, unknown> | undefined;
    do {
      const page = await doc.send(
        new QueryCommand({
          TableName: tableName,
          KeyConditionExpression: 'pk = :pk',
          ExpressionAttributeValues: { ':pk': `TRACE#${traceId}` },
          ConsistentRead: true,
          ...(projection === undefined ? {} : { ProjectionExpression: projection }),
          ...(startKey === undefined ? {} : { ExclusiveStartKey: startKey }),
        }),
      );
      items.push(...((page.Items ?? []) as Item[]));
      startKey = page.LastEvaluatedKey;
    } while (startKey !== undefined);
    return items;
  }

  async function isPinned(traceId: TraceId): Promise<boolean> {
    const res = await doc.send(new GetCommand({ TableName: tableName, Key: { pk: `TRACE#${traceId}`, sk: 'PIN' }, ConsistentRead: true }));
    return res.Item !== undefined;
  }

  return {
    queryTrace: (traceId) => queryAll(traceId),
    async putEpisode(traceId, episode, expiresAt, nowEpochMs) {
      const json = JSON.stringify(episode);
      await doc.send(
        new PutCommand({
          TableName: tableName,
          Item: {
            pk: `TRACE#${traceId}`,
            sk: 'EPISODE',
            type: 'EPISODE',
            createdAt: new Date(nowEpochMs).toISOString(),
            expiresAt,
            bytes: new TextEncoder().encode(json).length,
            json,
          },
        }),
      );
    },
    async deleteTrace(traceId) {
      if (await isPinned(traceId)) return 0;
      const keys = await queryAll(traceId, 'pk, sk');
      for (const { pk, sk } of keys) {
        await doc.send(new DeleteCommand({ TableName: tableName, Key: { pk, sk } }));
      }
      return keys.length;
    },
    isPinned,
    async listPins(): Promise<PlaygroundCard[]> {
      const cards: PlaygroundCard[] = [];
      let startKey: Record<string, unknown> | undefined;
      do {
        const page = await doc.send(
          new QueryCommand({
            TableName: tableName,
            KeyConditionExpression: 'pk = :pk',
            ExpressionAttributeValues: { ':pk': 'PLAYGROUND' },
            ...(startKey === undefined ? {} : { ExclusiveStartKey: startKey }),
          }),
        );
        for (const item of (page.Items ?? []) as Item[]) {
          if (
            item.type === 'CARD' &&
            typeof item.bug === 'number' &&
            typeof item.title === 'string' &&
            typeof item.tryIt === 'string' &&
            typeof item.ticketId === 'string' &&
            isTraceId(item.ticketId)
          ) {
            cards.push({
              bug: item.bug,
              title: item.title,
              ticketId: item.ticketId,
              tryIt: item.tryIt,
            });
          }
        }
        startKey = page.LastEvaluatedKey;
      } while (startKey !== undefined);
      return cards.sort((a, b) => a.bug - b.bug);
    },
    takeSlot: (kind, nowEpochMs) => takeDailySlot(kind, nowEpochMs, doc, tableName),
  };
}

let shared: BtmStore | undefined;

/** One store per process, on BTM_TABLE. */
export function defaultStore(): BtmStore {
  if (shared === undefined) {
    const table = process.env.BTM_TABLE;
    if (table === undefined) throw new Error('BTM_TABLE is not set');
    shared = makeStore(btmDocumentClient(), table);
  }
  return shared;
}

export function queryTrace(traceId: TraceId): Promise<Item[]> {
  return defaultStore().queryTrace(traceId);
}

export function putEpisode(traceId: TraceId, episode: Episode, expiresAt: number, nowEpochMs: number): Promise<void> {
  return defaultStore().putEpisode(traceId, episode, expiresAt, nowEpochMs);
}

export function deleteTrace(traceId: TraceId): Promise<number> {
  return defaultStore().deleteTrace(traceId);
}

export function isPinned(traceId: TraceId): Promise<boolean> {
  return defaultStore().isPinned(traceId);
}

export function listPins(): Promise<PlaygroundCard[]> {
  return defaultStore().listPins();
}
