import type { ErrorSignature, SourceSite } from './types.ts';

export function codeOfError(err: unknown): string {
  throw new Error('not implemented');
}

export function formatSignature(code: string, site: SourceSite | null): ErrorSignature {
  throw new Error('not implemented');
}

export function signatureOfError(err: unknown, skipPrefixes?: readonly string[]): { signature: ErrorSignature; site: SourceSite | null } {
  throw new Error('not implemented');
}
