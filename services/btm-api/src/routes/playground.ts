import type { HttpApiEvent, HttpResult, Playground } from '@btm/shared';
import { defaultStore } from '../store.ts';
import type { BtmStore } from '../store.ts';

const JSON_TYPE = 'application/json; charset=utf-8';

/** GET /api/btm/playground (CONTRACTS 5.3.11). */
export async function getPlayground(_event: HttpApiEvent, store?: BtmStore): Promise<HttpResult> {
  const s = store ?? defaultStore();
  const cards = await s.listPins();
  const body: Playground = { v: 1, cards };
  return {
    statusCode: 200,
    headers: { 'content-type': JSON_TYPE },
    body: JSON.stringify(body),
  };
}
