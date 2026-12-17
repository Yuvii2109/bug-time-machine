import type { Deleted } from '@btm/shared';
import { COPY } from '../copy.ts';

export type AfterDelete = 'gone' | 'pinned' | 'refreshed' | 'error';

export function afterDelete(deleted: number, refetchStatus: number): AfterDelete {
  if (refetchStatus === 404) return 'gone';
  if (refetchStatus === 200 && deleted === 0) return 'pinned';
  if (refetchStatus === 200) return 'refreshed';
  return 'error';
}

export function consentDeleteText(result: Deleted | null): string {
  if (result === null) return COPY.deleteFailed;
  return result.deleted > 0 ? COPY.deleted : COPY.nothingDeleted;
}
