import type { RawCapture } from '@btm/shared';

export function heroRaw(): RawCapture {
  return {
    raw: true,
    v: 1,
    ref: '4bf92f3577b34da6a3ce929d0e0e4736',
    traceId: '4bf92f3577b34da6a3ce929d0e0e4736',
    spanId: '00f067aa0ba902b7',
    app: 'darwaza',
    status: 'saved',
    trigger: { kind: 'capture-code', code: 'NO_SUCH_ID' },
    createdAt: '2026-12-17T14:30:00.000Z',
    expiresAt: 1798122600,
    hiddenAfter: null,
    gitSha: '3f9c2e1a7b4d5e6f8091a2b3c4d5e6f708192a3b',
    instant: { timeEpoch: 1797517800000, tz: ':UTC' },
    request: {
      method: 'POST',
      routeKey: 'POST /api/app/signin',
      rawPath: '/api/app/signin',
      pathParameters: {},
      headers: {
        'content-type': 'application/json',
        traceparent: '00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01',
      },
      body: { email: 'Tanvi.Rathod@Outlook.com' },
    },
    response: { statusCode: 404, code: 'NO_SUCH_ID' },
    signature: 'NO_SUCH_ID @ signIn, apps/darwaza-api/src/auth/signin.ts:14',
    site: { fn: 'signIn', path: 'apps/darwaza-api/src/auth/signin.ts', line: 14 },
    labels: { route: 'sign-in', storedBy: { 'ACCT#': 'sign-up' } },
    dbTape: [
      {
        i: 0,
        op: 'GetItem',
        table: 'AppTable',
        input: { Key: { pk: 'ACCT#Tanvi.Rathod@Outlook.com', sk: 'ACCOUNT' } },
        outcome: { kind: 'not-found' },
      },
    ],
    probes: [
      {
        ofCall: 0,
        operator: 'lower',
        table: 'AppTable',
        key: { pk: 'ACCT#tanvi.rathod@outlook.com', sk: 'ACCOUNT' },
        found: true,
        item: {
          pk: 'ACCT#tanvi.rathod@outlook.com',
          sk: 'ACCOUNT',
          userId: 'u_7c1e4a9b2d5f8036',
        },
      },
    ],
    sceneFacts: {},
    expectation: null,
    logs: [],
  };
}
