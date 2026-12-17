import { useEffect, useState } from 'react';
import { App as DarwazaApp } from '@darwaza/web/app';
import { COPY } from './copy.ts';
import { matchWebRoute } from './routes.ts';

function currentPath(): string {
  const path = location.hash.slice(1);
  return path === '' ? '/' : path;
}

// BTM's Shell: #/ticket/:id and #/playground are BTM pages; every other hash is Darwaza's own App.
export function App() {
  const [path, setPath] = useState(currentPath);

  useEffect(() => {
    const onHashChange = (): void => setPath(currentPath());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const screen = matchWebRoute(path)?.route.screen;
  if (screen === 'TicketPage' || screen === 'Playground') {
    return (
      <main>
        <p>{COPY.notBuilt}</p>
      </main>
    );
  }
  return <DarwazaApp />;
}
