import { useEffect, useRef, useState } from 'react';
import { stepText } from '@btm/shared';
import type { Ref, Step, Ticket } from '@btm/shared';
import { getTicket, messageOf } from '../api.ts';
import { btm } from '../btm.ts';
import { COPY } from '../copy.ts';
import { consentDeleteText } from '../ticket/delete.ts';
import { fingerprintLines, standInSummary } from '../ticket/view.ts';

export interface ConsentTarget {
  ref: Ref;
  mode: 'capture' | 'report';
}

export interface ConsentPreviewProps {
  capture: ConsentTarget;
  onClose: () => void;
}

type LoadState =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'loaded'; ticket: Ticket; steps: readonly Step[] };

export function ConsentPreview({ capture, onClose }: ConsentPreviewProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [loadState, setLoadState] = useState<LoadState>({ kind: 'loading' });
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteResult, setDeleteResult] = useState<{ text: string; failed: boolean } | null>(null);
  const removed = deleteResult !== null && !deleteResult.failed;

  useEffect(() => {
    headingRef.current?.focus();
    let cancelled = false;
    void getTicket(capture.ref).then((result) => {
      if (cancelled) return;
      if (!result.ok) {
        setLoadState({ kind: 'error', message: messageOf(result.error) });
        return;
      }
      setLoadState({ kind: 'loaded', ticket: result.data, steps: btm.steps() });
    });
    return () => {
      cancelled = true;
    };
  }, [capture.ref]);

  async function handleSend(): Promise<void> {
    setSending(true);
    setSendError(null);
    const result = await btm.send(capture.ref);
    setSending(false);
    if (result.ok) {
      setSent(true);
    } else {
      setSendError(messageOf({ code: result.code, message: result.message }));
    }
  }

  async function handleDelete(): Promise<void> {
    setDeleting(true);
    setDeleteResult(null);
    const result = await btm.discard(capture.ref);
    setDeleting(false);
    setDeleteResult({ text: consentDeleteText(result), failed: result === null });
  }

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="consent-title" data-btm-ignore="">
      <h2 id="consent-title" tabIndex={-1} ref={headingRef}>
        {COPY.consentTitle}
      </h2>
      {capture.mode === 'report' && <p>{COPY.reportThanks}</p>}
      <p>
        {COPY.consentPlanStart}
        <strong>{COPY.consentPlanSend}</strong>
        {COPY.consentPlanMiddle}
        <strong>{COPY.consentPlanDelete}</strong>
        {COPY.consentPlanEnd}
      </p>

      {loadState.kind === 'loading' && <p role="status">{COPY.consentLoading}</p>}
      {loadState.kind === 'error' && (
        <p role="alert">
          {COPY.consentLoadError} {loadState.message}
        </p>
      )}
      {loadState.kind === 'loaded' && (
        <>
          <h3>{COPY.stepsHeading}</h3>
          {loadState.steps.length === 0 ? (
            <p>{COPY.noStepsYet}</p>
          ) : (
            <ol>
              {loadState.steps.map((step, i) => (
                <li key={i}>{stepText(step)}</li>
              ))}
            </ol>
          )}

          <h3>{COPY.fingerprintHeading}</h3>
          {(() => {
            const fps = fingerprintLines(loadState.ticket.capsule);
            return fps.length === 0 ? (
              <p>{COPY.noFingerprints}</p>
            ) : (
              <ul>
                {fps.map((f) => (
                  <li key={f.path}>{f.text}</li>
                ))}
              </ul>
            );
          })()}

          <h3>{COPY.standInsHeading}</h3>
          {(() => {
            const summary = standInSummary(loadState.ticket.capsule);
            return summary.length === 0 ? (
              <p>{COPY.noStandInsConsent}</p>
            ) : (
              summary.map((line, i) => <p key={i}>{line}</p>)
            );
          })()}

          {!sent && !removed && (
            <button
              type="button"
              data-testid="consent-send"
              aria-label={COPY.sendButton}
              disabled={sending || deleting}
              onClick={handleSend}
            >
              {sending ? COPY.sending : COPY.sendButton}
            </button>
          )}
          {!removed && (
            <button
              type="button"
              data-testid="consent-delete"
              aria-label={COPY.deleteButton}
              disabled={sending || deleting}
              onClick={handleDelete}
            >
              {deleting ? COPY.deleting : COPY.deleteButton}
            </button>
          )}
          {deleteResult !== null && <p role={deleteResult.failed ? 'alert' : 'status'}>{deleteResult.text}</p>}
          {sent && (
            <>
              <p role="status">{COPY.sent}</p>
              <a href={`#/ticket/${capture.ref}`} data-testid="consent-open-ticket" onClick={onClose}>
                {COPY.openTicket}
              </a>
            </>
          )}
          {sendError !== null && !removed && (
            <p role="alert" data-testid="consent-error">
              {sendError}
            </p>
          )}
        </>
      )}

      <button type="button" data-testid="consent-close" onClick={onClose}>
        {COPY.close}
      </button>
    </div>
  );
}
