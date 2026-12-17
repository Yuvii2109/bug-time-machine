const LETTERS = 'abcdefghijklmnopqrstuvwxyz';
const EXAMPLE_DOMAINS = ['example.com', 'example.org', 'example.net'] as const;
const TEST_DOMAINS = ['mail.test', 'post.test'] as const;

// A reserved stand-in domain of the given length in code points (CONTRACTS 4.4); seed is 32 bytes.
// It does not know the original domain: fakeCapsule redraws until the two differ.
export function standInDomain(length: number, seed: Uint8Array): string {
  const byte = (i: number): number => seed[i] ?? 0;
  if (length === 11) return EXAMPLE_DOMAINS[byte(30) % 3] ?? EXAMPLE_DOMAINS[0];
  if (length === 9) return TEST_DOMAINS[byte(30) % 2] ?? TEST_DOMAINS[0];
  if (length < 6) return 'a.test';
  let letters = '';
  for (let k = 0; k < length - 5; k += 1) {
    letters += LETTERS.charAt(byte((24 + k) % 32) % 26);
  }
  return letters + '.test';
}
