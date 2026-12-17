import type { NavStep } from '@btm/shared';

export function matchNavRoute(hashPath: string, routes: readonly string[]): string {
  const segments = hashPath.split('/');
  for (const template of routes) {
    const parts = template.split('/');
    if (parts.length !== segments.length) continue;
    const matches = parts.every((part, i) => {
      const segment = segments[i] ?? '';
      return part.startsWith(':') ? segment !== '' : part === segment;
    });
    if (matches) return template;
  }
  return '(unmatched)';
}

export function navStepOf(hash: string, routes: readonly string[], t: number): NavStep {
  const raw = hash.startsWith('#') ? hash.slice(1) : hash;
  const path = raw === '' ? '/' : raw;
  return { kind: 'nav', t, route: matchNavRoute(path, routes) };
}
