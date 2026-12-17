import type { NavStep } from '@btm/shared';

/** B8: the same matching as matchWebRoute in apps/web/src/routes.ts; returns the first matching template, else '(unmatched)'. */
export function matchNavRoute(hashPath: string, routes: readonly string[]): string {
  const segments = hashPath.split('/');
  for (const route of routes) {
    const template = route.split('/');
    if (template.length !== segments.length) continue;
    const matches = template.every((part, i) => {
      const segment = segments[i] ?? '';
      return part.startsWith(':') ? segment !== '' : part === segment;
    });
    if (matches) return route;
  }
  return '(unmatched)';
}

/** B8: a nav step for the hash without its leading '#' ('/' when nothing is left). */
export function navStepOf(hash: string, routes: readonly string[], t: number): NavStep {
  const path = hash.startsWith('#') ? hash.slice(1) : hash;
  return { kind: 'nav', t, route: matchNavRoute(path === '' ? '/' : path, routes) };
}
