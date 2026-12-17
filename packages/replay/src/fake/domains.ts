export function standInDomain(length: number, seed: Uint8Array): string {
  if (length === 11) {
    return ['example.com', 'example.org', 'example.net'][(seed[30] ?? 0) % 3] ?? 'example.com';
  }
  if (length === 9) {
    return ['mail.test', 'post.test'][(seed[30] ?? 0) % 2] ?? 'mail.test';
  }
  if (length < 6) {
    return 'a.test';
  }
  let letters = '';
  for (let index = 0; index < length - 5; index += 1) {
    letters += 'abcdefghijklmnopqrstuvwxyz'[(seed[(24 + index) % 32] ?? 0) % 26] ?? 'a';
  }
  return `${letters}.test`;
}
