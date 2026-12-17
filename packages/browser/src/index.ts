import { EPISODE_MAX_STEPS, FLAG_CODE_RE } from '@btm/shared';
import type { Deleted, EpisodeAccepted, Ref, ReportAccepted, RequestStep, Step } from '@btm/shared';
import { CLICK_SELECTOR, IGNORE_ATTRIBUTE, clickStepOf } from './clicks.ts';
import { installFetchWrapper } from './fetch-wrapper.ts';
import { inputStepOf } from './inputs.ts';
import { createRing } from './ring.ts';

export { routeTemplateOf } from './fetch-wrapper.ts';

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
  installFetchWrapper(window, {
    pageOrigin: location.origin,
    endpoint: options.endpoint,
    now,
    onRequest: (step) => {
      ring.push(step);
    },
  });

  const created: BtmClient = {
    flag(code: string): void {
      if (FLAG_CODE_RE.test(code)) ring.push({ kind: 'flag', t: now(), code });
    },
    send(ref: Ref): Promise<SendResult> {
      return Promise.reject(new Error('not implemented'));
    },
    discard(ref: Ref): Promise<Deleted | null> {
      return Promise.reject(new Error('not implemented'));
    },
    report(): Promise<ReportAccepted | null> {
      return Promise.reject(new Error('not implemented'));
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
