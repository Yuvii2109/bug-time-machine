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

// standInSummary's "Fake value: <value>" line shows the value as a monospace chip; the text is unchanged.
const FAKE_VALUE_PREFIX = 'Fake value: ';

function SummaryLine({ line }: { line: string }) {
  if (!line.startsWith(FAKE_VALUE_PREFIX)) return <>{line}</>;
  return (
    <>
      {FAKE_VALUE_PREFIX}
      <code className="btm-fake">{line.slice(FAKE_VALUE_PREFIX.length)}</code>
    </>
  );
}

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

  // Escape does what Close does, wherever focus is while the dialog is open.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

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
    <div role="dialog" aria-modal="true" aria-labelledby="consent-title" className="btm-modal" data-btm-ignore="">
      <div className="btm-modal-panel">
        <h2 id="consent-title" tabIndex={-1} ref={headingRef}>
          {COPY.consentTitle}
        </h2>
        {capture.mode === 'report' && <p className="btm-thanks">{COPY.reportThanks}</p>}
        <p className="btm-plan">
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
              <ol className="btm-steps btm-steps--compact">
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
                <ul className="btm-fingerprints">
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
                <div className="btm-standin-summary">
                  {summary.map((line, i) => (
                    <p key={i}>
                      <SummaryLine line={line} />
                    </p>
                  ))}
                </div>
              );
            })()}
          </>
        )}

        <div className="btm-modal-actions">
          {loadState.kind === 'loaded' && (
            <>
              {!sent && !removed && (
                <button
                  type="button"
                  className="btm-btn btm-btn--primary"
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
                  className="btm-btn btm-btn--danger"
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
                  <a
                    href={`#/ticket/${capture.ref}`}
                    className="btm-btn btm-btn--primary"
                    data-testid="consent-open-ticket"
                    onClick={onClose}
                  >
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

          <button type="button" className="btm-btn btm-btn--ghost" data-testid="consent-close" onClick={onClose}>
            {COPY.close}
          </button>
        </div>
      </div>
    </div>
  );
}
