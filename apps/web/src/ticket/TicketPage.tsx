import { useEffect, useState } from 'react';
import { ERROR_MESSAGES, isTraceId, permalink, stepText } from '@btm/shared';
import type { CauseReport, Ticket } from '@btm/shared';
import { analyzeTicket, deleteTicket, getTicket, messageOf } from '../api.ts';
import { COPY } from '../copy.ts';
import { issueUrl } from '../issue-url.ts';
import { CausesTable } from './CausesTable.tsx';
import { BedrockChip } from './BedrockChip.tsx';
import { HonestCard } from './HonestCard.tsx';
import { controlLine, labelled, replaysLine, shaNote, showHonest, showWording } from './causes.ts';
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
    <main data-btm-ignore="">
      <h1>{COPY.ticketTitle}</h1>
      <p>
        <code>{id}</code>
      </p>
      <p className="banner">{COPY.demoNote}</p>
      <button
        type="button"
        data-testid="ticket-delete"
        aria-label={COPY.deleteNow}
        disabled={deleting}
        onClick={handleDelete}
      >
        {deleting ? COPY.deleting : COPY.deleteNow}
      </button>{' '}
      <a
        href={issueHref}
        data-testid="ticket-issue"
        aria-label={COPY.fileIssue}
        target="_blank"
        rel="noopener noreferrer"
      >
        {COPY.fileIssue}
      </a>
      {deleteStatus !== null && <p role="status">{deleteStatus}</p>}
      {deleteError !== null && <p role="alert">{deleteError}</p>}

      <h2>{COPY.failureHeading}</h2>
      <p>
        <code>{capsule.signature}</code>
      </p>
      <p>
        {COPY.wherePrefix}
        {whereItFailed(capsule)}
        {COPY.commitWord}
        {failurePermalink !== null ? (
          <a href={failurePermalink} target="_blank" rel="noopener noreferrer">
            {sha7(capsule.gitSha)} ↗
          </a>
        ) : (
          sha7(capsule.gitSha)
        )}
      </p>
      <p>
        {COPY.requestPrefix}
        {requestLine(capsule)}
      </p>
      <p>{capturedAtText(capsule.createdAt)}</p>
      {otherNote !== null && <p>{otherNote}</p>}
      {ticket.reported && <p>{COPY.reportedNote}</p>}

      <h2>{COPY.ticketSteps}</h2>
      {ticket.episode === null ? (
        <p>{COPY.noStepsSent}</p>
      ) : (
        <ol>
          {ticket.episode.steps.map((step, i) => (
            <li key={i}>{stepText(step)}</li>
          ))}
        </ol>
      )}

      <h2>{COPY.ticketFingerprints}</h2>
      {fps.length === 0 ? (
        <p>{COPY.noFingerprints}</p>
      ) : (
        <ul>
          {fps.map((f) => (
            <li key={f.path}>
              <code>{f.path}</code>: {f.text}
            </li>
          ))}
        </ul>
      )}

      <h2>{COPY.ticketStandIns}</h2>
      {rows.length === 0 ? (
        <p>{COPY.noStandIns}</p>
      ) : (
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
      )}

      <h2>{COPY.causesHeading}</h2>
      {analysis === null ? (
        <>
          <p>{COPY.notAnalysed}</p>
          <button
            type="button"
            data-testid="ticket-analyze"
            aria-label={COPY.findCauses}
            disabled={analyzing}
            onClick={handleAnalyze}
          >
            {COPY.findCauses}
          </button>
          {analyzing && <p role="status">{COPY.analysing}</p>}
          {analyzeError !== null && <p role="alert">{analyzeError}</p>}
        </>
      ) : (
        <>
          {(() => {
            const shaNoteText = shaNote(analysis);
            const linkDiffText = labelled(COPY.linkDiff, analysis.linkDiff);
            const probeLineText = labelled(COPY.shadowProbe, analysis.probeLine);
            const causesPermalink = permalink(capsule.site, analysis.sha.capsule);
            return (
              <>
                <p>
                  <strong>{analysis.verdictText}</strong> {controlLine(analysis)}
                  {COPY.commitPrefix}
                  {causesPermalink !== null ? (
                    <a href={causesPermalink} target="_blank" rel="noopener noreferrer">
                      {sha7(analysis.sha.capsule)} ↗
                    </a>
                  ) : (
                    sha7(analysis.sha.capsule)
                  )}
                </p>
                {shaNoteText !== null && <p>{shaNoteText}</p>}
                {showHonest(analysis) && analysis.honest !== null && <HonestCard card={analysis.honest} />}
                {analysis.rows.length > 0 && <CausesTable rows={analysis.rows} namesPerFlip={analysis.namesPerFlip} />}
                {analysis.headline.length > 0 && (
                  <ul data-testid="causes-headline">
                    {analysis.headline.map((sentence, i) => (
                      <li key={i}>{sentence}</li>
                    ))}
                  </ul>
                )}
                {linkDiffText !== null && <p>{linkDiffText}</p>}
                {probeLineText !== null && <p>{probeLineText}</p>}
                {analysis.notTested.length > 0 && (
                  <>
                    <p>{COPY.notTested}</p>
                    <ul>
                      {analysis.notTested.map((line, i) => (
                        <li key={i}>{line}</li>
                      ))}
                    </ul>
                  </>
                )}
                <p>{replaysLine(analysis)}</p>
                {showWording(analysis) && analysis.wording !== null && (
                  <>
                    <h3>{COPY.productTeamHeading}</h3>
                    <blockquote>{analysis.wording.shown}</blockquote>
                    <BedrockChip report={analysis} />
                  </>
                )}
              </>
            );
          })()}
        </>
      )}

      <h2>{COPY.tapeHeading}</h2>
      {capsule.dbTape.length === 0 ? (
        <p>{COPY.noTape}</p>
      ) : (
        <ol>
          {capsule.dbTape.map((entry) => (
            <li key={entry.i}>
              <code>{tapeLine(entry)}</code>
            </li>
          ))}
        </ol>
      )}

      <h2>{COPY.probesHeading}</h2>
      <p>{COPY.probesIntro}</p>
      {capsule.probes.length === 0 ? (
        <p>{COPY.noProbes}</p>
      ) : (
        <ul>
          {capsule.probes.map((probe, i) => (
            <li key={i}>
              <code>{probeText(probe)}</code>
            </li>
          ))}
        </ul>
      )}

      <h2>{COPY.devHeading}</h2>
      <pre>
        <code>{cmds.join('\n')}</code>
      </pre>
      <button type="button" data-testid="ticket-copy-replay" aria-label={COPY.copyCommands} onClick={handleCopy}>
        {COPY.copyCommands}
      </button>
      {copyStatus !== null && <span role="status">{copyStatus}</span>}
    </main>
  );
}
