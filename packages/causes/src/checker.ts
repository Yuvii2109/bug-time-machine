import type { BedrockInput } from '@btm/shared';

export function checkWording(
  reply: string | null,
  input: BedrockInput,
): { accepted: boolean; rejectedBecause: string | null } {
  throw new Error('not implemented');
}
