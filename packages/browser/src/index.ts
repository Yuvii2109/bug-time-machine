import { EPISODE_MAX_BYTES, EPISODE_MAX_STEPS, ERROR_MESSAGES, FLAG_CODE_RE } from '@btm/shared';
import type { Deleted, EpisodeAccepted, Ref, ReportAccepted, RequestStep, Step, TraceId } from '@btm/shared';
import { CLICK_SELECTOR, IGNORE_ATTRIBUTE, clickStepOf } from './clicks.ts';
import { buildEpisode, currentEnv, findTrigger, trimEpisode } from './episode.ts';
import { CLIENT_MESSAGES } from './errors.ts';
import { installFetchWrapper, shouldNotify } from './fetch-wrapper.ts';
import { newTabId } from './ids.ts';
import { inputStepOf } from './inputs.ts';
import { navStepOf } from './nav.ts';
import { createRing } from './ring.ts';
import { canSend, discardTicket, postEpisode, postReport } from './transport.ts';

export { flagCodeOf, routeTemplateOf } from './fetch-wrapper.ts';
export { matchNavRoute } from './nav.ts';
export { trimEpisode } from './episode.ts';
export { CLIENT_MESSAGES, errorFromBody } from './errors.ts';

export interface InitOptions {
  endpoint: string;
  app: string;
  release?: string;
  routes?: readonly string[];
  onCapture?: (capture: Capture) => void;
}
export interface Capture { ref: Ref; status: number; step: RequestStep }
export type SendResult = EpisodeAccepted | { ok: false; code: string; message: string };
export interface BtmClient {
  flag(code: string): void;
  send(ref: Ref): Promise<SendResult>;
  discard(ref: Ref): Promise<Deleted | null>;
  report(): Promise<ReportAccepted | null>;
  steps(): readonly Step[];
  onCapture(listener: (capture: Capture) => void): () => void;
}

type FieldElement = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
interface Counts { pasted: number; edits: number }

const IGNORE_SELECTOR = `[${IGNORE_ATTRIBUTE}]`;
const SKIPPED_INPUT_TYPES = new Set(['checkbox', 'submit', 'button']);

let client: BtmClient | null = null;

function now(): number {
  return Math.round(performance.now());
}

/** The global fetch (wrapped by B2, which passes BTM's own endpoint through untouched). */
function globalFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  return fetch(input, init);
}

// Inputs, textareas and selects outside [data-btm-ignore]; never checkbox, submit or button inputs.
function recordedField(target: EventTarget | null): FieldElement | null {
  if (!(target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement)) {
    return null;
  }
  if (target instanceof HTMLInputElement && SKIPPED_INPUT_TYPES.has(target.type.toLowerCase())) return null;
  return target.closest(IGNORE_SELECTOR) === null ? target : null;
}

// B1: a page-level singleton; a second call returns the first client unchanged.
export function init(options: InitOptions): BtmClient {
  if (client !== null) return client;

  const ring = createRing<Step>(EPISODE_MAX_STEPS);
  const counts = new WeakMap<Element, Counts>();
  const listeners = new Set<(capture: Capture) => void>();
  const routes = options.routes ?? [];
  const tabId = newTabId();
  let lastNotifiedAt: number | null = null;
  let lastSentAt: number | null = null;
  let lastTraceId: TraceId | null = null;

  // B8: a nav step at init and on every hashchange.
  ring.push(navStepOf(location.hash, routes, now()));
  window.addEventListener('hashchange', () => {
    ring.push(navStepOf(location.hash, routes, now()));
  });

  // B5: input events count edits (and pastes); a change event pushes the step and resets the counters.
  document.addEventListener(
    'input',
    (event) => {
      const field = recordedField(event.target);
      if (field === null) return;
      const c = counts.get(field) ?? { pasted: 0, edits: 0 };
      c.edits += 1;
      if (event instanceof InputEvent && (event.inputType === 'insertFromPaste' || event.inputType === 'insertFromDrop')) {
        c.pasted += 1;
      }
      counts.set(field, c);
    },
    { capture: true },
  );
  document.addEventListener(
    'change',
    (event) => {
      const field = recordedField(event.target);
      if (field === null) return;
      ring.push(inputStepOf(field, field.value, counts.get(field) ?? { pasted: 0, edits: 0 }, now()));
      counts.delete(field);
    },
    { capture: true },
  );

  // B6: the closest clickable ancestor-or-self, outside [data-btm-ignore].
  document.addEventListener(
    'click',
    (event) => {
      const target = event.target;
      if (!(target instanceof Element) || target.closest(IGNORE_SELECTOR) !== null) return;
      const clickable = target.closest(CLICK_SELECTOR);
      if (clickable !== null) ring.push(clickStepOf(clickable, now()));
    },
    { capture: true },
  );

  // B2, B3: same-origin /api/ requests (never BTM's own endpoint) get a traceparent and a request step.
  // B12a: a 4xx code becomes a flag step right after its request step. B4 runs last, so a capture already holds the flag.
  installFetchWrapper(window, {
    pageOrigin: location.origin,
    endpoint: options.endpoint,
    now,
    onRequest: (step, traceId, flagCode) => {
      ring.push(step);
      lastTraceId = traceId;
      if (flagCode !== null) ring.push({ kind: 'flag', t: now(), code: flagCode });
      if (step.ref === null || !shouldNotify(lastNotifiedAt, step.t)) return;
      lastNotifiedAt = step.t;
      const capture: Capture = { ref: step.ref, status: step.status, step };
      for (const listener of listeners) {
        try {
          listener(capture);
        } catch {
          // A broken listener never breaks the page's fetch.
        }
      }
    },
  });

  const created: BtmClient = {
    flag(code: string): void {
      if (FLAG_CODE_RE.test(code)) ring.push({ kind: 'flag', t: now(), code });
    },
    // B10: one episode per tab per minute, only after the user's click. The minute starts after a 201.
    async send(ref: Ref): Promise<SendResult> {
      const sendTime = now();
      if (!canSend(lastSentAt, sendTime)) return { ok: false, code: 'TOO_SOON', message: CLIENT_MESSAGES.TOO_SOON };
      const steps = ring.all();
      const trigger = findTrigger(steps, ref);
      if (trigger === null) return { ok: false, code: 'NO_SUCH_TICKET', message: ERROR_MESSAGES.NO_SUCH_TICKET };
      const episode = trimEpisode(
        buildEpisode({ app: options.app, release: options.release ?? 'dev', tabId, traceId: ref, trigger, steps, env: currentEnv() }),
        EPISODE_MAX_BYTES,
      );
      const result = await postEpisode(options.endpoint, episode, globalFetch);
      if (result.ok) lastSentAt = sendTime;
      return result;
    },
    // B11.
    discard(ref: Ref): Promise<Deleted | null> {
      return discardTicket(options.endpoint, ref, globalFetch);
    },
    // B13.
    async report(): Promise<ReportAccepted | null> {
      if (lastTraceId === null) return null;
      const accepted = await postReport(options.endpoint, lastTraceId, globalFetch);
      if (accepted !== null) ring.push({ kind: 'report', t: now() });
      return accepted;
    },
    steps(): readonly Step[] {
      return ring.all();
    },
    onCapture(listener: (capture: Capture) => void): () => void {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
  if (options.onCapture !== undefined) created.onCapture(options.onCapture);
  client = created;
  return created;
}
