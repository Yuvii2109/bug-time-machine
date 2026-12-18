import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { SceneFacts, ShadowProbe, ValueListRule, WithTimeMachineOptions } from '@btm/shared';
import type { RawDbCall } from '../src/context.ts';
import { sceneFactsOf } from '../src/scene-facts.ts';

const DISPOSABLE: ValueListRule = { name: 'disposable-domains', field: 'email', part: 'domain', has: (domain) => domain === 'mailinator.com' };
const OPTS6: WithTimeMachineOptions = {
  app: 'darwaza',
  captureCodes: [],
  tables: {},
  valueKinds: { email: 'email', name: 'text' },
  valueLists: [DISPOSABLE],
};

function F(a: boolean, b: boolean, c: boolean, d: boolean, e: boolean): SceneFacts {
  return { domainIsPublicWebmail: a, domainIsReservedOrTest: b, matchedAppValueList: c, exactLookupHit: d, lowercaseLookupHit: e };
}

const SN2_BODY = { email: 'Test.User@Example.com' };

test('SN1 a disposable domain matches the app value list', () => {
  assert.deepEqual(sceneFactsOf({ email: 'someone@mailinator.com' }, OPTS6, [], []), { 'request.body.email': F(false, false, true, false, false) });
});

test('SN2 example.com is reserved or test', () => {
  assert.deepEqual(sceneFactsOf(SN2_BODY, OPTS6, [], []), { 'request.body.email': F(false, true, false, false, false) });
});

test('SN3 outlook.com is public webmail', () => {
  assert.deepEqual(sceneFactsOf({ email: 'Tanvi.Rathod@Outlook.com' }, OPTS6, [], []), { 'request.body.email': F(true, false, false, false, false) });
});

test('SN4 example.org is reserved or test', () => {
  assert.deepEqual(sceneFactsOf({ email: 'a.b@example.org' }, OPTS6, [], []), { 'request.body.email': F(false, true, false, false, false) });
});

test('SN5 a GetItem that found its row is an exact lookup hit', () => {
  const calls: RawDbCall[] = [{ op: 'GetItem', table: 'AppTable', input: { Key: { pk: 'ACCT#x', sk: 'ACCOUNT' } }, outcome: { kind: 'found', item: { pk: 'ACCT#x', sk: 'ACCOUNT' } } }];
  assert.deepEqual(sceneFactsOf(SN2_BODY, OPTS6, calls, []), { 'request.body.email': F(false, true, false, true, false) });
});

test('SN6 a found lower probe is a lowercase lookup hit; a found trim probe is not', () => {
  const probe: ShadowProbe = { ofCall: 0, operator: 'lower', table: 'AppTable', key: { pk: 'ACCT#x', sk: 'ACCOUNT' }, found: true, item: null };
  assert.equal(sceneFactsOf(SN2_BODY, OPTS6, [], [probe])['request.body.email']?.lowercaseLookupHit, true);
  assert.equal(sceneFactsOf(SN2_BODY, OPTS6, [], [{ ...probe, operator: 'trim' }])['request.body.email']?.lowercaseLookupHit, false);
});

test('SN7 a null body or a body without an email field gives no facts', () => {
  assert.deepEqual(sceneFactsOf(null, OPTS6, [], []), {});
  assert.deepEqual(sceneFactsOf({ name: 'Kiran Rao' }, OPTS6, [], []), {});
});

test('SN8 a value list whose has throws counts as no match and does not throw', () => {
  const throwing: ValueListRule = {
    ...DISPOSABLE,
    has: () => {
      throw new Error('list unavailable');
    },
  };
  const facts = sceneFactsOf({ email: 'someone@mailinator.com' }, { ...OPTS6, valueLists: [throwing] }, [], []);
  assert.equal(facts['request.body.email']?.matchedAppValueList, false);
});

test('SN9 the facts hold no part of the address', () => {
  const text = JSON.stringify(sceneFactsOf({ email: 'someone@mailinator.com' }, OPTS6, [], []));
  assert.equal(text.includes('mailinator'), false);
  assert.equal(text.includes('someone'), false);
});
