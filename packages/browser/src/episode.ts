import type { Episode, EpisodeEnv, Ref, ReportStep, RequestStep, Step } from '@btm/shared';

function utf8Bytes(value: unknown): number {
  return new TextEncoder().encode(JSON.stringify(value)).length;
}

/** Rule 2: a new object; drops the oldest steps until the UTF-8 size fits, else returns it with no steps. */
export function trimEpisode(episode: Episode, maxBytes: number): Episode {
  const out: Episode = { ...episode, steps: [...episode.steps] };
  while (utf8Bytes(out) > maxBytes && out.steps.length > 0) {
    out.steps.shift();
  }
  return out;
}

/** Rule 3: v 1 and the parts, keys in the 3.3 order. */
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

/** Rule 3: the newest request step whose ref equals `ref`, else the newest report step, else null. */
export function findTrigger(steps: readonly Step[], ref: Ref): RequestStep | ReportStep | null {
  for (let i = steps.length - 1; i >= 0; i -= 1) {
    const step = steps[i];
    if (step?.kind === 'request' && step.ref === ref) return step;
  }
  for (let i = steps.length - 1; i >= 0; i -= 1) {
    const step = steps[i];
    if (step?.kind === 'report') return step;
  }
  return null;
}

/** Rule 3 (DOM; not unit-tested). */
export function currentEnv(): EpisodeEnv {
  return {
    lang: navigator.language,
    tz: Intl.DateTimeFormat().resolvedOptions().timeZone,
    viewport: { w: window.innerWidth, h: window.innerHeight },
  };
}
