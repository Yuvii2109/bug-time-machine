import { init } from '@btm/browser';
import type { BtmClient } from '@btm/browser';
import { WEB_ROUTE_PATHS } from './routes.ts';

// CONTRACTS 7.4 "Web build variable": the BTM commit in deployed builds, "dev" on the dev server.
function releaseOf(): string {
  const sha: unknown = import.meta.env.VITE_GIT_SHA;
  return typeof sha === 'string' && sha !== '' ? sha : 'dev';
}

export const btm: BtmClient = init({ endpoint: '/api/btm', app: 'darwaza', release: releaseOf(), routes: WEB_ROUTE_PATHS });

// Dev only: type btm.steps() in the DevTools console. Vite drops this branch from production builds.
if (import.meta.env.DEV) {
  (window as Window & { btm?: BtmClient }).btm = btm;
}
