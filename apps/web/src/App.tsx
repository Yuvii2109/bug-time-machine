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
      <main>
        <p>{COPY.notBuilt}</p>
      </main>
    );
  } else {
    page = <DarwazaApp />;
  }

  return (
    <>
      {page}
      {capture !== null && <ConsentPreview key={capture.ref} capture={capture} onClose={() => setCapture(null)} />}
    </>
  );
}
