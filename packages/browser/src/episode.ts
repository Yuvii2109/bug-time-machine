import type { Episode, EpisodeEnv, Ref, RequestStep, Step } from '@btm/shared';

const utf8 = new TextEncoder();

export function trimEpisode(episode: Episode, maxBytes: number): Episode {
  const steps = [...episode.steps];
  while (steps.length > 0 && utf8.encode(JSON.stringify({ ...episode, steps })).byteLength > maxBytes) {
    steps.shift();
  }
  return { ...episode, steps };
}

export function buildEpisode(parts: Omit<Episode, 'v'>): Episode {
  return {
    v: 1,
    app: parts.app,
    release: parts.release,
    tabId: parts.tabId,
    traceId: parts.traceId,
    trigger: parts.trigger,
    steps: parts.steps,
    env: parts.env,
  };
}

export function findTrigger(steps: readonly Step[], ref: Ref): RequestStep | null {
  for (let i = steps.length - 1; i >= 0; i -= 1) {
    const step = steps[i];
    if (step !== undefined && step.kind === 'request' && step.ref === ref) {
      return step;
    }
  }
  return null;
}

export function currentEnv(): EpisodeEnv {
  return {
    lang: navigator.language,
    tz: Intl.DateTimeFormat().resolvedOptions().timeZone,
    viewport: {
      w: window.innerWidth,
      h: window.innerHeight,
    },
  };
}
