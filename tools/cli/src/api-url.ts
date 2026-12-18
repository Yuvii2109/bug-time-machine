export function apiUrl(
  flag: string | undefined,
  env: Record<string, string | undefined>,
  envLocalText: string | null,
): string | null {
  let raw = flag !== undefined && flag !== '' ? flag : env.BTM_API_URL !== undefined && env.BTM_API_URL !== '' ? env.BTM_API_URL : '';
  if (raw === '' && envLocalText !== null) {
    for (const line of envLocalText.split('\n')) {
      const cleaned = line.endsWith('\r') ? line.slice(0, -1) : line;
      if (cleaned.startsWith('BTM_API_URL=')) {
        raw = cleaned.slice('BTM_API_URL='.length);
        break;
      }
    }
  }
  if (raw === '') return null;
  const trimmed = raw.endsWith('/') ? raw.slice(0, -1) : raw;
  if (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://127.0.0.1') ||
    trimmed.startsWith('http://localhost')
  ) {
    return trimmed;
  }
  return null;
}
