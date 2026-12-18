import { useEffect, useState } from 'react';
import { ERROR_MESSAGES, isTraceId, permalink, stepText } from '@btm/shared';
import type { CauseReport, Ticket } from '@btm/shared';
import { analyzeTicket, deleteTicket, getTicket, messageOf } from '../api.ts';
import { COPY } from '../copy.ts';
import { issueUrl } from '../issue-url.ts';
import { CausesTable } from './CausesTable.tsx';
import { BedrockChip } from './BedrockChip.tsx';
import { controlLine, labelled, replaysLine, shaNote, showWording } from './causes.ts';
import { afterDelete } from './delete.ts';
import {
  capturedAtText,
  fingerprintLines,
  otherCapsulesNote,
  probeText,
  replayCommands,
  requestLine,
  sha7,
  standInRows,
  tapeLine,
  whereItFailed,
} from './view.ts';

export interface TicketPageProps {
  id: string;
}

type TicketState =
  | { kind: 'loading' }
  | { kind: 'error'; status: number; message: string }
  | { kind: 'loaded'; ticket: Ticket };

export function TicketPage({ id }: TicketPageProps) {
  const validId = isTraceId(id);
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<TicketState>({ kind: 'loading' });
  const [copyStatus, setCopyStatus] = useState<string | null>(null);
  const [analysisOverride, setAnalysisOverride] = useState<CauseReport | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleteStatus, setDeleteStatus] = useState<string | null>(null);

  useEffect(() => {
    if (!validId) return;
    let cancelled = false;
    setState({ kind: 'loading' });
    void getTicket(id).then((result) => {
      if (cancelled) return;
      if (!result.ok) {
        setState({ kind: 'error', status: result.status, message: messageOf(result.error) });
        return;
      }
      setState({ kind: 'loaded', ticket: result.data });
    });
    return () => {
      cancelled = true;
    };
  }, [id, validId, attempt]);

  if (!validId) {
    return (
      <main data-btm-ignore="">
        <p role="alert">{ERROR_MESSAGES.BAD_ID}</p>
        <a href="#/">{COPY.goToStart}</a>
      </main>
    );
  }

  if (state.kind === 'loading') {
    return (
      <main data-btm-ignore="">
        <p role="status">{COPY.ticketLoading}</p>
      </main>
    );
  }

  if (state.kind === 'error') {
    return (
      <main data-btm-ignore="">
        <p role="alert">{state.message}</p>
        {state.status === 404 ? (
          <a href="#/">{COPY.goToStart}</a>
        ) : (
          <button type="button" onClick={() => setAttempt((a) => a + 1)}>
            {COPY.tryAgain}
          </button>
        )}
      </main>
    );
  }

  const { ticket } = state;
  const { capsule } = ticket;
  const fps = fingerprintLines(capsule);
  const rows = standInRows(capsule);
  const otherNote = otherCapsulesNote(ticket.otherCapsules);
  const cmds = replayCommands(id);
  const analysis = analysisOverride ?? ticket.analysis;
  const pageUrl = `${window.location.origin}${window.location.pathname}`;
  const issueHref = issueUrl(analysis !== ticket.analysis ? { ...ticket, analysis } : ticket, pageUrl);
  const failurePermalink = permalink(capsule.site, capsule.gitSha);

  async function handleAnalyze(): Promise<void> {
    setAnalyzing(true);
    setAnalyzeError(null);
    const result = await analyzeTicket(id);
    setAnalyzing(false);
    if (result.ok) {
      setAnalysisOverride(result.data);
    } else {
      setAnalyzeError(messageOf(result.error));
    }
  }

  async function handleDelete(): Promise<void> {
    setDeleting(true);
    setDeleteError(null);
    setDeleteStatus(null);
    const del = await deleteTicket(id);
    if (!del.ok) {
      setDeleting(false);
      setDeleteError(messageOf(del.error));
      return;
    }
    const refetched = await getTicket(id);
    setDeleting(false);
    const outcome = afterDelete(del.data.deleted, refetched.status);
    if (outcome === 'gone') {
      setState({ kind: 'error', status: 404, message: ERROR_MESSAGES.NO_SUCH_TICKET });
    } else if (outcome === 'pinned') {
      setDeleteStatus(COPY.pinnedNoDelete);
    } else if (outcome === 'refreshed' && refetched.ok) {
      setState({ kind: 'loaded', ticket: refetched.data });
      setAnalysisOverride(null);
    } else {
      setState({
        kind: 'error',
        status: refetched.status,
        message: !refetched.ok ? messageOf(refetched.error) : COPY.tryAgain,
      });
    }
  }

  async function handleCopy(): Promise<void> {
    try {
      if (typeof navigator === 'undefined' || navigator.clipboard === undefined) {
        setCopyStatus(COPY.copyFailed);
        return;
      }
      await navigator.clipboard.writeText(cmds.join('\n'));
      setCopyStatus(COPY.copied);
    } catch {
      setCopyStatus(COPY.copyFailed);
    }
  }

  return (
    <main className="btm-page" data-btm-ignore="">
      <header className="btm-ticket-header">
        <div className="btm-ticket-header-top">
          <div>
            <div className="btm-kicker">Developer inspector</div>
            <h1 className="btm-ticket-title">{COPY.ticketTitle}</h1>
            <code className="btm-trace-id">{id}</code>
          </div>
          <div className="btm-actions">
            <a
              href={issueHref}
              className="btm-btn btm-btn-primary"
              data-testid="ticket-issue"
              aria-label={COPY.fileIssue}
              target="_blank"
              rel="noopener noreferrer"
            >
              {COPY.fileIssue}
            </a>
            <button
              type="button"
              className="btm-btn btm-btn-danger"
              data-testid="ticket-delete"
              aria-label={COPY.deleteNow}
              disabled={deleting}
              onClick={handleDelete}
            >
              {deleting ? COPY.deleting : COPY.deleteNow}
            </button>
          </div>
        </div>
        <p className="banner">{COPY.demoNote}</p>
        {deleteStatus !== null && <p className="btm-status" role="status">{deleteStatus}</p>}
        {deleteError !== null && <p className="btm-alert" role="alert">{deleteError}</p>}
      </header>

      <div className="btm-layout">
        <div className="btm-col">
          <section className="btm-card btm-card-accent">
            <h2>{COPY.causesHeading}</h2>
            {analysis === null ? (
              <>
                <p className="btm-muted">{COPY.notAnalysed}</p>
                <div style={{ marginTop: '0.75rem' }}>
                  <button
                    type="button"
                    className="btm-btn btm-btn-primary"
                    data-testid="ticket-analyze"
                    aria-label={COPY.findCauses}
                    disabled={analyzing}
                    onClick={handleAnalyze}
                  >
                    {COPY.findCauses}
                  </button>
                </div>
                {analyzing && <p className="btm-status" role="status">{COPY.analysing}</p>}
                {analyzeError !== null && <p className="btm-alert" role="alert">{analyzeError}</p>}
              </>
            ) : (
              (() => {
                const shaNoteText = shaNote(analysis);
                const linkDiffText = labelled(COPY.linkDiff, analysis.linkDiff);
                const probeLineText = labelled(COPY.shadowProbe, analysis.probeLine);
                const causesPermalink = permalink(capsule.site, analysis.sha.capsule);
                return (
                  <>
                    <p className="btm-verdict">
                      <strong>{analysis.verdictText}</strong> {controlLine(analysis)}
                      {COPY.commitPrefix}
                      {causesPermalink !== null ? (
                        <a className="btm-link" href={causesPermalink} target="_blank" rel="noopener noreferrer">
                          {sha7(analysis.sha.capsule)} ↗
                        </a>
                      ) : (
                        sha7(analysis.sha.capsule)
                      )}
                    </p>
                    {shaNoteText !== null && <p className="btm-muted">{shaNoteText}</p>}
                    {analysis.rows.length > 0 && <CausesTable rows={analysis.rows} namesPerFlip={analysis.namesPerFlip} />}
                    {analysis.headline.length > 0 && (
                      <ul className="btm-list" data-testid="causes-headline">
                        {analysis.headline.map((sentence, i) => (
                          <li key={i}>{sentence}</li>
                        ))}
                      </ul>
                    )}
                    {linkDiffText !== null && <p className="btm-kv">{linkDiffText}</p>}
                    {probeLineText !== null && <p className="btm-kv">{probeLineText}</p>}
                    {analysis.notTested.length > 0 && (
                      <>
                        <p className="btm-muted" style={{ marginTop: '0.75rem' }}>{COPY.notTested}</p>
                        <ul className="btm-list">
                          {analysis.notTested.map((line, i) => (
                            <li key={i}>{line}</li>
                          ))}
                        </ul>
                      </>
                    )}
                    <p className="btm-muted" style={{ marginTop: '0.6rem' }}>{replaysLine(analysis)}</p>
                    {showWording(analysis) && analysis.wording !== null && (
                      <>
                        <h3>{COPY.productTeamHeading}</h3>
                        <blockquote className="btm-blockquote">{analysis.wording.shown}</blockquote>
                        <BedrockChip report={analysis} />
                      </>
                    )}
                  </>
                );
              })()
            )}
          </section>

          <section className="btm-card">
            <h2>{COPY.ticketSteps}</h2>
            {ticket.episode === null ? (
              <p className="btm-muted">{COPY.noStepsSent}</p>
            ) : (
              <ol className="btm-timeline">
                {ticket.episode.steps.map((step, i) => (
                  <li key={i}>{stepText(step)}</li>
                ))}
              </ol>
            )}
          </section>

          <section className="btm-card">
            <h2>{COPY.devHeading}</h2>
            <div className="btm-code-block">
              <div className="btm-code-bar">
                <span>Local replay</span>
                <button
                  type="button"
                  className="btm-btn btm-btn-ghost"
                  style={{ minHeight: '28px', padding: '0.15rem 0.5rem', fontSize: '0.75rem' }}
                  data-testid="ticket-copy-replay"
                  aria-label={COPY.copyCommands}
                  onClick={handleCopy}
                >
                  {COPY.copyCommands}
                </button>
              </div>
              <pre className="btm-pre">
                <code>{cmds.join('\n')}</code>
              </pre>
            </div>
            {copyStatus !== null && <span className="btm-muted" role="status">{copyStatus}</span>}
          </section>
        </div>

        <aside className="btm-col">
          <section className="btm-card">
            <h2>{COPY.failureHeading}</h2>
            <code className="btm-signature">{capsule.signature}</code>
            <p className="btm-kv">
              {COPY.wherePrefix}
              {whereItFailed(capsule)}
              {COPY.commitWord}
              {failurePermalink !== null ? (
                <a className="btm-link" href={failurePermalink} target="_blank" rel="noopener noreferrer">
                  {sha7(capsule.gitSha)} ↗
                </a>
              ) : (
                sha7(capsule.gitSha)
              )}
            </p>
            <p className="btm-kv">
              {COPY.requestPrefix}
              <code>{requestLine(capsule)}</code>
            </p>
            <p className="btm-muted" style={{ marginTop: '0.5rem' }}>{capturedAtText(capsule.createdAt)}</p>
            {otherNote !== null && <p className="btm-muted">{otherNote}</p>}
            {ticket.reported && <p className="btm-status">{COPY.reportedNote}</p>}
          </section>

          <section className="btm-card">
            <h2>{COPY.ticketFingerprints}</h2>
            {fps.length === 0 ? (
              <p className="btm-muted">{COPY.noFingerprints}</p>
            ) : (
              <ul className="btm-code-list">
                {fps.map((f) => (
                  <li key={f.path}>
                    <div><code>{f.path}</code></div>
                    <div className="btm-muted">{f.text}</div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="btm-card">
            <h2>{COPY.ticketStandIns}</h2>
            {rows.length === 0 ? (
              <p className="btm-muted">{COPY.noStandIns}</p>
            ) : (
              <div className="btm-table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>{COPY.colWhere}</th>
                      <th>{COPY.colRole}</th>
                      <th>{COPY.colValue}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r, i) => (
                      <tr key={i}>
                        <td>
                          <code>{r.where}</code>
                        </td>
                        <td>{r.role}</td>
                        <td>
                          <code>{r.value}</code>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="btm-card">
            <h2>{COPY.tapeHeading}</h2>
            {capsule.dbTape.length === 0 ? (
              <p className="btm-muted">{COPY.noTape}</p>
            ) : (
              <ol className="btm-code-list">
                {capsule.dbTape.map((entry) => (
                  <li key={entry.i}>
                    <code>{tapeLine(entry)}</code>
                  </li>
                ))}
              </ol>
            )}
          </section>

          <section className="btm-card">
            <h2>{COPY.probesHeading}</h2>
            <p className="btm-muted" style={{ marginBottom: '0.5rem' }}>{COPY.probesIntro}</p>
            {capsule.probes.length === 0 ? (
              <p className="btm-muted">{COPY.noProbes}</p>
            ) : (
              <ul className="btm-code-list">
                {capsule.probes.map((probe, i) => (
                  <li key={i}>
                    <code>{probeText(probe)}</code>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>
      </div>
    </main>
  );
}
