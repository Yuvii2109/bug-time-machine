import { DARWAZA_ROUTE_PATHS } from '@darwaza/web/routes';

export interface WebRoute { path: string; screen: string; task: string }

export const WEB_ROUTES: readonly WebRoute[] = [
  { path: '/',                 screen: 'Landing',          task: 'B-T05' },
  { path: '/signup',           screen: 'SignUp',           task: 'B-T05' },
  { path: '/signin',           screen: 'SignIn',           task: 'B-T05' },
  { path: '/home',             screen: 'Home',             task: 'B-T05' },
  { path: '/dues',             screen: 'PayDues',          task: 'B-T19' },
  { path: '/guests/new',       screen: 'PreapproveGuest',  task: 'B-T20' },
  { path: '/guests/:id/pass',  screen: 'GuestPass',        task: 'B-T20' },
  { path: '/ticket/:id',       screen: 'TicketPage',       task: 'B-T08' },
  { path: '/playground',       screen: 'Playground',       task: 'B-T21b' },
] as const;

export const WEB_ROUTE_PATHS: readonly string[] = [...DARWAZA_ROUTE_PATHS, '/ticket/:id', '/playground'];

export interface RouteMatch { route: WebRoute; params: Record<string, string> }

export function matchWebRoute(hashPath: string): RouteMatch | null {
  throw new Error('not implemented');
}
