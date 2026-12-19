/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { CauseReport, Episode, Ticket } from '@btm/shared';
import {
  DARWAZA_LOCAL_ORIGIN,
  HERO_REF,
  createMockState,
  decorateAppReply,
  isAppPath,
  mockAnswer,
} from '../mock/routes.ts';
import type { MockFixtures, MockReply, MockRequest, MockState, UpstreamReply } from '../mock/routes.ts';

const NOW = 1797517800000;
const JSON_TYPE = 'application/json; charset=utf-8';

function readFixture(folder: string): unknown {
  return JSON.parse(readFileSync(fileURLToPath(new URL(`../../../fixtures/${folder}/hero.sample.json`, import.meta.url)), 'utf8'));
}

function readF(): MockFixtures {
  return {
    ticket: readFixture('tickets') as Ticket,
    report: readFixture('reports') as CauseReport,
    episode: readFixture('episodes') as Episode,
  };
}

function req(method: string, path: string, body: string): MockRequest {
  return { method, path, headers: {}, body };
}

function UP(status: number, body: string): UpstreamReply {
  return { status, headers: { 'content-type': JSON_TYPE }, body };
}

function answer(state: MockState, F: MockFixtures, method: string, path: string, body = ''): MockReply {
  return mockAnswer(state, F, req(method, path, body), NOW);
}

const TICKET = `/api/btm/tickets/${HERO_REF}`;
const DC1_BODY = '{"code":"NO_SUCH_ID","message":"No account with this email"}';

test('DC1', () => {
  const out = decorateAppReply(req('POST', '/api/app/signin', '{"email":"Test.User@Example.com"}'), UP(404, DC1_BODY));
  assert.equal(out.status, 404);
  assert.equal(out.body, DC1_BODY);
  assert.equal(out.headers['x-btm-ref'], '4bf92f3577b34da6a3ce929d0e0e4736');
  assert.equal(out.headers['content-type'], 'application/json; charset=utf-8');
  assert.equal(Object.hasOwn(out.headers, 'x-btm-status'), false);
});

test('DC2', () => {
  const out = decorateAppReply(req('POST', '/api/app/signin', '{"email":"quota@example.com"}'), UP(404, DC1_BODY));
  assert.equal(out.headers['x-btm-status'], 'quota');
  assert.equal(Object.hasOwn(out.headers, 'x-btm-ref'), false);
});

test('DC3', () => {
  const out = decorateAppReply(req('POST', '/api/app/signin', '{"email":"notstored@example.com"}'), UP(404, DC1_BODY));
  assert.equal(out.headers['x-btm-status'], 'not-stored');
  assert.equal(Object.hasOwn(out.headers, 'x-btm-ref'), false);
});

test('DC4', () => {
  const up = UP(200, '{"userId":"u_2b8d4f6a1c3e5079","name":"Kiran Rao","flat":"D-449"}');
  assert.deepEqual(decorateAppReply(req('POST', '/api/app/signin', '{"email":"kiran.rao@example.com"}'), up), up);
});

test('DC5', () => {
  const body = '{"code":"DISPOSABLE_EMAIL","message":"Disposable email addresses are not allowed"}';
  const out = decorateAppReply(req('POST', '/api/app/signup', '{"email":"someone@mailinator.com","name":"Asha"}'), UP(400, body));
  assert.equal(out.status, 400);
  assert.equal(out.body, body);
  assert.equal(out.headers['x-btm-ref'], HERO_REF);
});

test('DC6', () => {
  const up = UP(409, '{"code":"ALREADY_REGISTERED","message":"This email is already registered"}');
  assert.deepEqual(decorateAppReply(req('POST', '/api/app/signup', '{"email":"taken@example.com","name":"Asha"}'), up), up);
});

test('DC7', () => {
  const out = decorateAppReply(req('GET', '/api/app/me', ''), UP(500, '{"message":"Something went wrong"}'));
  assert.equal(out.status, 500);
  assert.deepEqual(JSON.parse(out.body), { message: 'Something went wrong', ref: '4bf92f3577b34da6a3ce929d0e0e4736' });
  assert.equal(out.headers['x-btm-ref'], HERO_REF);
});

test('DC8', () => {
  const up = UP(400, '{"code":"BAD_EMAIL","message":"Enter a valid email address"}');
  assert.deepEqual(decorateAppReply(req('POST', '/api/app/signin', '{"email":"not-an-email"}'), up), up);
});

test('DC9', () => {
  const u = UP(404, DC1_BODY);
  decorateAppReply(req('POST', '/api/app/signin', '{"email":"Test.User@Example.com"}'), u);
  assert.equal(Object.hasOwn(u.headers, 'x-btm-ref'), false);
});

test('DC10', () => {
  assert.deepEqual(
    ['/api/app/signin', '/api/app/guests/p_0123456789abcdef/pass', '/api/btm/episodes', '/api/app', '/api/application'].map(isAppPath),
    [true, true, false, false, false],
  );
});

test('DC11', () => {
  assert.equal(DARWAZA_LOCAL_ORIGIN, 'http://127.0.0.1:8780');
});

test('MK11', () => {
  const F = readF();
  const out = answer(createMockState(F), F, 'GET', TICKET);
  assert.equal(out.status, 200);
  assert.deepEqual(out.body, { ...F.ticket, analysis: null });
});

test('MK12', () => {
  const F = readF();
  const state = createMockState(F);
  const first = answer(state, F, 'POST', `${TICKET}/analyze`);
  assert.equal(first.status, 200);
  assert.equal(first.delayMs, 1500);
  assert.equal(first.headers['x-btm-cache'], 'miss');
  assert.deepEqual(first.body, F.report);
  const second = answer(state, F, 'POST', `${TICKET}/analyze`);
  assert.equal(second.delayMs, 0);
  assert.equal(second.headers['x-btm-cache'], 'hit');
  const got = answer(state, F, 'GET', TICKET);
  assert.deepEqual((got.body as { analysis: unknown }).analysis, F.report);
});

test('MK13', () => {
  const F = readF();
  const state = createMockState(F);
  assert.deepEqual(answer(state, F, 'DELETE', TICKET).body, { deleted: 3 });
  assert.deepEqual(answer(state, F, 'DELETE', TICKET).body, { deleted: 0 });
  const got = answer(state, F, 'GET', TICKET);
  assert.equal(got.status, 404);
  assert.deepEqual(got.body, { code: 'NO_SUCH_TICKET', message: 'No such ticket. It may have been deleted.' });
});

test('MK14', () => {
  const F = readF();
  const state = createMockState(F);
  const ok = answer(state, F, 'POST', '/api/btm/episodes', JSON.stringify(F.episode));
  assert.equal(ok.status, 201);
  assert.deepEqual(ok.body, { ok: true, ticket: HERO_REF });
  const bad = answer(state, F, 'POST', '/api/btm/episodes', '{"v":2}');
  assert.equal(bad.status, 400);
  assert.deepEqual(bad.body, { code: 'BAD_EPISODE', message: 'The episode does not match the contract' });
  const big = answer(state, F, 'POST', '/api/btm/episodes', 'a'.repeat(8193));
  assert.equal(big.status, 413);
  assert.deepEqual(big.body, { code: 'TOO_LARGE', message: 'The request body is too large' });
});

test('MK15', () => {
  const F = readF();
  const out = answer(createMockState(F), F, 'GET', '/api/btm/tickets/xyz');
  assert.equal(out.status, 400);
  assert.deepEqual(out.body, { code: 'BAD_ID', message: 'That id is not valid' });
});

test('MK16', () => {
  const F = readF();
  const out = answer(createMockState(F), F, 'GET', '/api/nothing');
  assert.equal(out.status, 404);
  assert.deepEqual(out.body, { code: 'NOT_FOUND', message: 'No such route' });
});

test('MK17', () => {
  const F = readF();
  const replies: MockReply[] = [];
  replies.push(answer(createMockState(F), F, 'GET', TICKET));
  const s12 = createMockState(F);
  replies.push(answer(s12, F, 'POST', `${TICKET}/analyze`), answer(s12, F, 'POST', `${TICKET}/analyze`), answer(s12, F, 'GET', TICKET));
  const s13 = createMockState(F);
  replies.push(answer(s13, F, 'DELETE', TICKET), answer(s13, F, 'DELETE', TICKET), answer(s13, F, 'GET', TICKET));
  const s14 = createMockState(F);
  replies.push(
    answer(s14, F, 'POST', '/api/btm/episodes', JSON.stringify(F.episode)),
    answer(s14, F, 'POST', '/api/btm/episodes', '{"v":2}'),
    answer(s14, F, 'POST', '/api/btm/episodes', 'a'.repeat(8193)),
  );
  replies.push(answer(createMockState(F), F, 'GET', '/api/btm/tickets/xyz'));
  replies.push(answer(createMockState(F), F, 'GET', '/api/nothing'));
  for (const reply of replies) {
    assert.equal(reply.headers['content-type'], 'application/json; charset=utf-8');
  }
});

test('MK18', () => {
  const F = readF();
  const state = createMockState(F);
  answer(state, F, 'POST', '/api/btm/episodes', JSON.stringify(F.episode));
  const got = answer(state, F, 'GET', TICKET);
  assert.deepEqual((got.body as { episode: unknown }).episode, F.episode);
});

test('MK38', () => {
  const F = readF();
  const out = answer(createMockState(F), F, 'GET', '/api/btm/playground');
  assert.equal(out.status, 200);
  assert.deepEqual(out.body, {
    v: 1,
    cards: [
      {
        bug: 1,
        title: "#1 Capital letters in the email: 'No account'",
        ticketId: '4bf92f3577b34da6a3ce929d0e0e4736',
        tryIt: 'Sign up as test.user@example.com, then sign in as Test.User@Example.com.',
      },
    ],
  });
});

test('MK19', () => {
  const F = readF();
  const state = createMockState(F);
  const first = answer(state, F, 'POST', '/api/btm/reports', '{"traceId":"4bf92f3577b34da6a3ce929d0e0e4736"}');
  assert.equal(first.status, 201);
  assert.deepEqual(first.body, { ref: HERO_REF });
  const second = answer(state, F, 'POST', '/api/btm/reports', '{"traceId":"0af7651916cd43dd8448eb211c80319c"}');
  assert.equal(second.status, 201);
  assert.deepEqual(second.body, { ref: HERO_REF });
});

test('MK20', () => {
  const F = readF();
  const state = createMockState(F);
  const badId = answer(state, F, 'POST', '/api/btm/reports', '{"traceId":"XYZ"}');
  assert.equal(badId.status, 400);
  assert.equal((badId.body as { code: string }).code, 'BAD_ID');
  const badJson = answer(state, F, 'POST', '/api/btm/reports', '{bad');
  assert.equal(badJson.status, 400);
  assert.equal((badJson.body as { code: string }).code, 'BAD_JSON');
});

test('the mock reports route answers JSON that is not an object with BAD_ID, like the real route', () => {
  const F = readF();
  const state = createMockState(F);
  for (const body of ['null', '[]', '1', '"x"']) {
    const r = answer(state, F, 'POST', '/api/btm/reports', body);
    assert.equal(r.status, 400);
    assert.equal((r.body as { code: string }).code, 'BAD_ID');
  }
});
