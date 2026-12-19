import { useEffect, useState } from 'react';
import { ERROR_MESSAGES } from '@btm/shared';
import { App as DarwazaApp } from '@darwaza/web/app';
import { btm } from './btm.ts';
import { ConsentPreview } from './consent/ConsentPreview.tsx';
import type { ConsentTarget } from './consent/ConsentPreview.tsx';
import { COPY } from './copy.ts';
import { Playground } from './playground/Playground.tsx';
import { matchWebRoute } from './routes.ts';
import { TicketPage } from './ticket/TicketPage.tsx';

function currentPath(): string {
  const path = location.hash.slice(1);
  return path === '' ? '/' : path;
}

// BTM's Shell: #/ticket/:id and #/playground are BTM pages; every other hash is Darwaza's own App.
export function App() {
  const [path, setPath] = useState(currentPath);
  const [capture, setCapture] = useState<ConsentTarget | null>(null);
  const [reporting, setReporting] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);

  useEffect(() => {
    const onHashChange = (): void => {
      setPath(currentPath());
      setReportError(null);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => btm.onCapture((c) => setCapture({ ref: c.ref, mode: 'capture' })), []);

  async function handleReport(): Promise<void> {
    setReporting(true);
    setReportError(null);
    const accepted = await btm.report();
    setReporting(false);
    if (accepted === null) {
      setReportError(ERROR_MESSAGES.NOT_REPORTABLE);
      return;
    }
    setCapture({ ref: accepted.ref, mode: 'report' });
  }

  const reportFooter = (
    <footer className="btm-report" data-btm-ignore="">
      <button
        type="button"
        className="btm-report-button"
        data-testid="app-report"
        aria-label={COPY.reportButton}
        disabled={reporting}
        onClick={handleReport}
      >
        {reporting ? COPY.reporting : COPY.reportButton}
      </button>
      {reportError !== null && (
        <p role="alert" className="btm-report-error" data-testid="report-error">
          {reportError}
        </p>
      )}
    </footer>
  );

  const match = matchWebRoute(path);
  const screen = match?.route.screen;
  let page;
  if (screen === 'TicketPage') {
    const id = match?.params.id ?? '';
    page = <TicketPage key={id} id={id} />;
  } else if (screen === 'Playground') {
    page = <Playground />;
  } else {
    page = (
      <DarwazaApp
        signedInExtra={reportFooter}
        landingExtra={
          <a
            href="#/playground"
            className="btm-landing-link"
            data-testid="landing-playground"
            aria-label={COPY.landingPlayground}
          >
            {COPY.landingPlayground}
          </a>
        }
      />
    );
  }

  // While the consent dialog is open the page behind it is inert: Tab cannot reach the covered form.
  return (
    <>
      <div inert={capture !== null}>{page}</div>
      {capture !== null && <ConsentPreview key={capture.ref} capture={capture} onClose={() => setCapture(null)} />}
    </>
  );
}
