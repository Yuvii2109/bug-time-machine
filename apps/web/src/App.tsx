import { useEffect, useState } from 'react';
import type { Capture } from '@btm/browser';
import { App as DarwazaApp } from '@darwaza/web/app';
import { btm } from './btm.ts';
import { ConsentPreview } from './consent/ConsentPreview.tsx';
import { COPY } from './copy.ts';
import { matchWebRoute } from './routes.ts';
import { TicketPage } from './ticket/TicketPage.tsx';

function currentPath(): string {
  const path = location.hash.slice(1);
  return path === '' ? '/' : path;
}

// BTM's Shell: #/ticket/:id and #/playground are BTM pages; every other hash is Darwaza's own App.
export function App() {
  const [path, setPath] = useState(currentPath);
  const [capture, setCapture] = useState<Capture | null>(null);

  useEffect(() => {
    const onHashChange = (): void => setPath(currentPath());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => btm.onCapture(setCapture), []);

  const match = matchWebRoute(path);
  const screen = match?.route.screen;
  let page;
  if (screen === 'TicketPage') {
    const id = match?.params.id ?? '';
    page = <TicketPage key={id} id={id} />;
  } else if (screen === 'Playground') {
    page = (
      <main className="btm-page" data-btm-ignore="">
        <section className="btm-card">
          <div className="btm-kicker">Planned · B-T21a / B-T21b</div>
          <h2>Playground</h2>
          <p className="btm-muted">{COPY.notBuilt}</p>
        </section>
      </main>
    );
  } else {
    page = (
      <div className="btm-host-app">
        <DarwazaApp />
      </div>
    );
  }

  return (
    <>
      <header className="btm-topbar" data-btm-ignore="">
        <div className="btm-topbar-inner">
          <a href="#/" className="btm-brand">
            <span className="btm-brand-mark">B</span>
            <span>Bug Time Machine</span>
          </a>
          <nav className="btm-nav" aria-label="Bug Time Machine navigation">
            <a href="#/" className={`btm-nav-link${screen === undefined ? ' is-active' : ''}`}>
              Darwaza
            </a>
            <a
              href="#/ticket/4bf92f3577b34da6a3ce929d0e0e4736"
              className={`btm-nav-link${screen === 'TicketPage' ? ' is-active' : ''}`}
            >
              Sample Ticket
            </a>
            <a href="#/playground" className={`btm-nav-link${screen === 'Playground' ? ' is-active' : ''}`}>
              Playground
            </a>
          </nav>
        </div>
      </header>
      {page}
      {capture !== null && <ConsentPreview key={capture.ref} capture={capture} onClose={() => setCapture(null)} />}
    </>
  );
}
