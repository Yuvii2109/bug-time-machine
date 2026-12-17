import type { Deleted } from '@btm/shared';

export type AfterDelete = 'gone' | 'pinned' | 'refreshed' | 'error';

export function afterDelete(deleted: number, refetchStatus: number): AfterDelete {
  if (refetchStatus === 404) return 'gone';
  if (refetchStatus === 200 && deleted === 0) return 'pinned';
  if (refetchStatus === 200) return 'refreshed';
  return 'error';
}

export function consentDeleteText(result: Deleted | null): string {
  throw new Error('not implemented');
}
