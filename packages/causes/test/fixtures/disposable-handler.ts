import type { AppHandler, Capsule, JsonValue, ReplayTarget } from '@btm/shared';
import { AppError, jsonResult } from '@btm/shared';
import { readFileSync } from 'node:fs';

export const DISPOSABLE_TEST_SIGNATURE = 'DISPOSABLE_EMAIL @ signUp, packages/causes/test/fixtures/disposable-handler.ts:14';

const DISPOSABLE_DOMAINS = ['mailinator.com'];

// Test-only app with bug #6 (A-T15): sign-up rejects one disposable domain.
async function signUp(email: string) {
  const normalized = email.trim().toLowerCase();
  const domain = normalized.slice(normalized.lastIndexOf('@') + 1);
  if (DISPOSABLE_DOMAINS.includes(domain)) {
    throw new AppError('DISPOSABLE_EMAIL', 400);
  }
  return jsonResult(201, { ok: true });
}

const disposableApp: AppHandler = (event) => {
  const body = (event.body === undefined ? null : JSON.parse(event.body)) as JsonValue;
  if (!hasEmail(body)) return Promise.reject(new AppError('BAD_EMAIL', 400));
  return signUp(body.email);
};

function hasEmail(value: JsonValue): value is { email: string } {
  return typeof value === 'object'
    && value !== null
    && !Array.isArray(value)
    && typeof value.email === 'string';
}

export const disposableTarget: ReplayTarget = {
  app: disposableApp,
  btmOptions: { app: 'darwaza', captureCodes: ['DISPOSABLE_EMAIL'], tables: { AppTable: 'AppTable' } },
};

export function disposableTestCapsule(): Capsule {
  const sample = JSON.parse(
    readFileSync(import.meta.dirname + '/../../../../fixtures/capsules/hero.sample.json', 'utf8'),
  ) as Capsule;
  return {
    ...sample,
    signature: DISPOSABLE_TEST_SIGNATURE,
    site: { fn: 'signUp', path: 'packages/causes/test/fixtures/disposable-handler.ts', line: 14 },
    response: { statusCode: 400, code: 'DISPOSABLE_EMAIL' },
    sceneFacts: {
      'request.body.email': {
        domainIsPublicWebmail: false,
        domainIsReservedOrTest: false,
        matchedAppValueList: true,
      },
    },
  };
}
