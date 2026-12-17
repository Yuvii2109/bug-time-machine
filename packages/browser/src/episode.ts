import type { Episode, EpisodeEnv, Ref, RequestStep, Step } from '@btm/shared';

export function trimEpisode(episode: Episode, maxBytes: number): Episode {
  throw new Error('not implemented');
}

export function buildEpisode(parts: Omit<Episode, 'v'>): Episode {
  throw new Error('not implemented');
}

export function findTrigger(steps: readonly Step[], ref: Ref): RequestStep | null {
  throw new Error('not implemented');
}

export function currentEnv(): EpisodeEnv {
  throw new Error('not implemented');
}
