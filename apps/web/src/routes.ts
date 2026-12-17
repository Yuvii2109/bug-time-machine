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

// Segments must match one to one; a ':name' segment matches any non-empty segment, kept as is (not decoded).
export function matchWebRoute(hashPath: string): RouteMatch | null {
  const segments = hashPath.split('/');
  for (const route of WEB_ROUTES) {
    const template = route.path.split('/');
    if (template.length !== segments.length) continue;
    const params: Record<string, string> = {};
    const matches = template.every((part, i) => {
      const segment = segments[i] ?? '';
      if (part.startsWith(':')) {
        params[part.slice(1)] = segment;
        return segment !== '';
      }
      return part === segment;
    });
    if (matches) return { route, params };
  }
  return null;
}
