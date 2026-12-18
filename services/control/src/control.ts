export function handler(event: { email: string }): Promise<{ statusCode: 404; body: string }> {
  throw new Error('not implemented');
}
