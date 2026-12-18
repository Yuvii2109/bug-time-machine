import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handler } from '../src/control.ts';

const REPLY = { statusCode: 404, body: '{"code":"NO_SUCH_ID","message":"No account with this email"}' };

test('CO1 a sign-in failure logs once with the email and resolves the 404 NO_SUCH_ID reply', async (t) => {
  const error = t.mock.method(console, 'error', () => undefined);
  assert.deepEqual(await handler({ email: 'control.user@example.com' }), REPLY);
  assert.equal(error.mock.callCount(), 1);
  assert.deepEqual(error.mock.calls[0]?.arguments, ['Sign-in failed: no account for', 'control.user@example.com']);
});

test('CO2 an event with no email resolves the same reply and does not throw', async (t) => {
  t.mock.method(console, 'error', () => undefined);
  assert.deepEqual(await handler({} as { email: string }), REPLY);
});
