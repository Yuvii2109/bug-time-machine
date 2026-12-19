import { useEffect, useState } from 'react';
import type { Playground as PlaygroundData } from '@btm/shared';
import { DEMO_IMPORTED_USER_ID } from '@btm/shared';
import { setUserId } from '@darwaza/web/session';
import { getPlayground, messageOf } from '../api.ts';
import { COPY } from '../copy.ts';

type LoadState =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'loaded'; data: PlaygroundData };

export function Playground() {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<LoadState>({ kind: 'loading' });

  useEffect(() => {
    let cancelled = false;
    setState({ kind: 'loading' });
    void getPlayground().then((result) => {
      if (cancelled) return;
      if (!result.ok) {
        setState({ kind: 'error', message: messageOf(result.error) });
        return;
      }
      setState({ kind: 'loaded', data: result.data });
    });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  function handleImportedSignIn(): void {
    setUserId(DEMO_IMPORTED_USER_ID);
    window.location.hash = '#/home';
  }

  return (
    <main>
      <h1>{COPY.playgroundTitle}</h1>
      <p>{COPY.playgroundIntro}</p>
      <p>
        <button
          type="button"
          data-testid="playground-imported"
          aria-label={COPY.importedButton}
          onClick={handleImportedSignIn}
        >
          {COPY.importedButton}
        </button>
      </p>

      {state.kind === 'loading' && <p role="status">{COPY.playgroundLoading}</p>}
      {state.kind === 'error' && (
        <>
          <p role="alert" className="error" data-testid="form-error">
            {state.message}
          </p>
          <button type="button" data-btm-ignore="" onClick={() => setAttempt((a) => a + 1)}>
            {COPY.tryAgain}
          </button>
        </>
      )}
      {state.kind === 'loaded' && (
        state.data.cards.length === 0 ? (
          <p>{COPY.noPins}</p>
        ) : (
          <div data-btm-ignore="">
            {state.data.cards.map((card) => (
              <article key={card.bug} data-testid={`playground-card-${String(card.bug)}`}>
                <h2>{card.title}</h2>
                <p>{card.tryIt}</p>
                {card.bug === 6 && <p>{COPY.bug6Note}</p>}
                <a href={`#/ticket/${card.ticketId}`}>{COPY.openPinned}</a>
              </article>
            ))}
          </div>
        )
      )}
    </main>
  );
}
