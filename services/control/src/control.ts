/**
 * CONTRACTS 4.9 ControlFn: the "without BTM" positive control on btm-live. It logs like a stock app on purpose (one
 * console.error with the email), so the data-protection policy has something to mask, then replies 404 NO_SUCH_ID.
 * It never throws.
 */
export function handler(event: { email: string }): Promise<{ statusCode: 404; body: string }> {
  try {
    console.error('Sign-in failed: no account for', event.email);
  } catch {
    // Only a null event lands here; the control still replies.
  }
  return Promise.resolve({ statusCode: 404, body: '{"code":"NO_SUCH_ID","message":"No account with this email"}' });
}
