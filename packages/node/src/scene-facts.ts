import { canonical } from '@btm/replay';
import { PUBLIC_WEBMAIL_DOMAINS } from '@btm/shared';
import type { JsonValue, SceneFacts, ShadowProbe, ValueListRule, WithTimeMachineOptions } from '@btm/shared';
import type { RawDbCall } from './context.ts';

/** A readonly string[] view of the tuple, so includes() takes a plain string. */
const WEBMAIL_DOMAINS: readonly string[] = PUBLIC_WEBMAIL_DOMAINS;
const RESERVED_SUFFIXES: readonly string[] = ['.test', '.example', '.invalid', '.localhost'];
const RESERVED_DOMAINS: readonly string[] = ['example.com', 'example.net', 'example.org'];

/** The part of a canonical address a value-list rule names: the domain is after the last '@' ('' when there is none), the local part before it. */
function partOf(address: string, part: ValueListRule['part']): string {
  if (part === 'whole') return address;
  const at = address.lastIndexOf('@');
  if (part === 'domain') return at < 0 ? '' : address.slice(at + 1);
  return at < 0 ? address : address.slice(0, at);
}

/** A rule's own predicate on the part it names; a predicate that throws counts as false. */
function listMatches(rule: ValueListRule, address: string): boolean {
  try {
    return rule.has(partOf(address, rule.part));
  } catch {
    return false;
  }
}

/**
 * CONTRACTS 4.2 scene-facts.ts: yes/no facts about each top-level email field of the request body, computed on the RAW value in
 * memory before fakeCapsule. Only the booleans leave this function, never the value, its domain or its local part.
 */
export function sceneFactsOf(body: JsonValue | null, options: WithTimeMachineOptions, calls: readonly RawDbCall[], probes: readonly ShadowProbe[]): Record<string, SceneFacts> {
  const facts: Record<string, SceneFacts> = {};
  if (typeof body !== 'object' || body === null || Array.isArray(body)) return facts;
  const kinds = options.valueKinds ?? {};
  const exactLookupHit = calls.some((call) => call.op === 'GetItem' && call.outcome.kind === 'found');
  const lowercaseLookupHit = probes.some((probe) => probe.found && (probe.operator === 'lower' || probe.operator === 'canonical'));
  for (const [name, value] of Object.entries(body)) {
    if (typeof value !== 'string' || !Object.hasOwn(kinds, name) || kinds[name] !== 'email') continue;
    const address = canonical(value);
    const domain = partOf(address, 'domain');
    facts[`request.body.${name}`] = {
      domainIsPublicWebmail: WEBMAIL_DOMAINS.includes(domain),
      domainIsReservedOrTest: RESERVED_SUFFIXES.some((suffix) => domain.endsWith(suffix)) || RESERVED_DOMAINS.includes(domain),
      matchedAppValueList: (options.valueLists ?? []).some((rule) => rule.field === name && listMatches(rule, address)),
      exactLookupHit,
      lowercaseLookupHit,
    };
  }
  return facts;
}
