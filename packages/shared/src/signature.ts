import { APP_SKIP_PREFIXES } from './constants.ts';
import { isAppError } from './errors.ts';
import { siteFromStack } from './site.ts';
import type { ErrorSignature, SourceSite } from './types.ts';

const ERROR_CODE_RE = /^[A-Z][A-Z0-9_]*$/;

/** CONTRACTS 3.8 rules 1 to 4, first match wins. Rule 1 is structural (isAppError), so Darwaza's AppError counts. */
export function codeOfError(err: unknown): string {
  if (isAppError(err)) return err.code;
  if (err instanceof Error) {
    const code = (err as { code?: unknown }).code;
    if (typeof code === 'string' && ERROR_CODE_RE.test(code) && code !== err.name) return `${err.name}/${code}`;
    return err.name;
  }
  return 'NonError';
}

export function formatSignature(code: string, site: SourceSite | null): ErrorSignature {
  return site === null ? `${code} @ unknown` : `${code} @ ${site.fn}, ${site.path}:${site.line}`;
}

export function signatureOfError(err: unknown, skipPrefixes?: readonly string[]): { signature: ErrorSignature; site: SourceSite | null } {
  const code = codeOfError(err);
  const site = err instanceof Error ? siteFromStack(err.stack, skipPrefixes ?? APP_SKIP_PREFIXES) : null;
  return { signature: formatSignature(code, site), site };
}
