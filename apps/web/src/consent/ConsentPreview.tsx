import { useEffect, useRef, useState } from 'react';
import type { Capture } from '@btm/browser';
import { stepText } from '@btm/shared';
import type { Step, Ticket } from '@btm/shared';
import { getTicket, messageOf } from '../api.ts';
import { btm } from '../btm.ts';
import { COPY } from '../copy.ts';
import { consentDeleteText } from '../ticket/delete.ts';
import { fingerprintLines, standInSummary } from '../ticket/view.ts';

export interface ConsentPreviewProps {
  capture: Capture;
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
    <div className="btm-modal-backdrop" data-btm-ignore="">
      <div className="btm-modal" role="dialog" aria-modal="true" aria-labelledby="consent-title">
        <div className="btm-modal-header">
          <div>
            <h2 id="consent-title" tabIndex={-1} ref={headingRef}>
              {COPY.consentTitle}
            </h2>
            <p className="btm-muted" style={{ margin: '0.35rem 0 0' }}>
              {COPY.consentPlanStart}
              <strong>{COPY.consentPlanSend}</strong>
              {COPY.consentPlanMiddle}
              <strong>{COPY.consentPlanDelete}</strong>
              {COPY.consentPlanEnd}
            </p>
          </div>
          <button type="button" className="btm-btn btm-btn-ghost" data-testid="consent-close" onClick={onClose}>
            {COPY.close}
          </button>
        </div>

        <div className="btm-modal-body">
          {loadState.kind === 'loading' && <p className="btm-status" role="status">{COPY.consentLoading}</p>}
          {loadState.kind === 'error' && (
            <p className="btm-alert" role="alert">
              {COPY.consentLoadError} {loadState.message}
            </p>
          )}
          {loadState.kind === 'loaded' && (
            <>
              <section className="btm-modal-section">
                <h3>{COPY.stepsHeading}</h3>
                {loadState.steps.length === 0 ? (
                  <p className="btm-muted">{COPY.noStepsYet}</p>
                ) : (
                  <ol className="btm-timeline">
                    {loadState.steps.map((step, i) => (
                      <li key={i}>{stepText(step)}</li>
                    ))}
                  </ol>
                )}
              </section>

              <section className="btm-modal-section">
                <h3>{COPY.fingerprintHeading}</h3>
                {(() => {
                  const fps = fingerprintLines(loadState.ticket.capsule);
                  return fps.length === 0 ? (
                    <p className="btm-muted">{COPY.noFingerprints}</p>
                  ) : (
                    <ul className="btm-list">
                      {fps.map((f) => (
                        <li key={f.path}>{f.text}</li>
                      ))}
                    </ul>
                  );
                })()}
              </section>

              <section className="btm-modal-section">
                <h3>{COPY.standInsHeading}</h3>
                {(() => {
                  const summary = standInSummary(loadState.ticket.capsule);
                  return summary.length === 0 ? (
                    <p className="btm-muted">{COPY.noStandInsConsent}</p>
                  ) : (
                    summary.map((line, i) => <p key={i}>{line}</p>)
                  );
                })()}
              </section>

              {deleteResult !== null && (
                <p className={deleteResult.failed ? 'btm-alert' : 'btm-status'} role={deleteResult.failed ? 'alert' : 'status'}>
                  {deleteResult.text}
                </p>
              )}
              {sent && (
                <p className="btm-status" role="status">
                  {COPY.sent}
                </p>
              )}
              {sendError !== null && !removed && (
                <p className="btm-alert" role="alert" data-testid="consent-error">
                  {sendError}
                </p>
              )}
            </>
          )}
        </div>

        <div className="btm-modal-footer">
          {loadState.kind === 'loaded' && !removed ? (
            <button
              type="button"
              className="btm-btn btm-btn-danger"
              data-testid="consent-delete"
              aria-label={COPY.deleteButton}
              disabled={sending || deleting}
              onClick={handleDelete}
            >
              {deleting ? COPY.deleting : COPY.deleteButton}
            </button>
          ) : (
            <span />
          )}
          <div className="btm-actions">
            {loadState.kind === 'loaded' && !sent && !removed && (
              <button
                type="button"
                className="btm-btn btm-btn-primary"
                data-testid="consent-send"
                aria-label={COPY.sendButton}
                disabled={sending || deleting}
                onClick={handleSend}
              >
                {sending ? COPY.sending : COPY.sendButton}
              </button>
            )}
            {loadState.kind === 'loaded' && sent && (
              <a
                href={`#/ticket/${capture.ref}`}
                className="btm-btn btm-btn-primary"
                data-testid="consent-open-ticket"
                onClick={onClose}
              >
                {COPY.openTicket}
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
