import { createHmac } from 'node:crypto';
import type { Capsule, RawCapture, ValueKind } from '@btm/shared';
import { DROPPED, STAND_IN_KEPT, STAND_IN_NOT_KEPT } from '@btm/shared';
import { fingerprint } from '@btm/shared';
import type { CopyRole, StandIn, StandInCopy } from '@btm/shared';
import { applyShape, copyShapeOf } from './shape.ts';
import { classifyLeaf, leafRoleOf, type LeafRole } from './classify.ts';
import { canonical, splitPrefix } from './canonical.ts';
import { setAtPath } from './paths.ts';
import { NAME_PARTS } from './names.ts';
import { standInDomain } from './domains.ts';

export interface FakeOptions {
  key: Uint8Array;
  valueKinds?: Record<string, ValueKind>;
}

export function emailStandIn(canonicalEmail: string, seed: Uint8Array): string {
  const at = canonicalEmail.lastIndexOf('@');
  const local = at < 0 ? canonicalEmail : canonicalEmail.slice(0, at);
  const domain = at < 0 ? '' : canonicalEmail.slice(at + 1);
  const localPoints = Array.from(local);
  let localOutput = '';
  let runIndex = 0;
  let digitIndex = 0;
  let index = 0;

  while (index < localPoints.length) {
    const character = localPoints[index] ?? '';
    if (/\p{L}/u.test(character)) {
      const start = index;
      while (index < localPoints.length && /\p{L}/u.test(localPoints[index] ?? '')) {
        index += 1;
      }
      const runPoints = localPoints.slice(start, index);
      const run = runPoints.join('');
      if (runPoints.length >= 3 && runPoints.length <= 8) {
        const entries = NAME_PARTS.filter((part) => part.length === runPoints.length);
        const seedIndex = (seed[2 * runIndex] ?? 0) * 256 + (seed[2 * runIndex + 1] ?? 0);
        let pickedIndex = entries.length === 0 ? 0 : seedIndex % entries.length;
        if (entries[pickedIndex] === run && entries.length > 0) {
          pickedIndex = (pickedIndex + 1) % entries.length;
        }
        localOutput += entries[pickedIndex] ?? run;
      } else {
        for (let characterIndex = 0; characterIndex < runPoints.length; characterIndex += 1) {
          const byte = seed[(2 * runIndex + characterIndex) % 32] ?? 0;
          localOutput += 'abcdefghijklmnopqrstuvwxyz'[byte % 26] ?? 'a';
        }
      }
      runIndex += 1;
      continue;
    }
    if (/[0-9]/u.test(character)) {
      localOutput += String((seed[(20 + digitIndex) % 32] ?? 0) % 10);
      digitIndex += 1;
    } else {
      localOutput += character;
    }
    index += 1;
  }

  return `${localOutput}@${standInDomain([...domain].length, seed)}`;
}

export function fakeCapsule(raw: RawCapture, options: FakeOptions): Capsule {
  const leaves: Leaf[] = [];
  walk(raw.request.pathParameters, 'request.pathParameters', '', leaves);
  walk(raw.request.body, 'request.body', '', leaves);
  raw.dbTape.forEach((entry, index) => {
    walk(entry.input, `dbTape[${index}].input`, '', leaves);
    walk(entry.outcome, `dbTape[${index}].outcome`, '', leaves);
  });
  raw.probes.forEach((probe, index) => {
    walk(probe.key, `probes[${index}].key`, '', leaves);
    walk(probe.item, `probes[${index}].item`, '', leaves);
  });

  const groups = new Map<string, Group>();
  const orderedGroups: Group[] = [];
  for (const leaf of leaves) {
    const kind = classifyLeaf(leaf.fieldName, leaf.value, options.valueKinds);
    leaf.kind = kind;
    if (kind === 'id' || kind === 'amount') {
      continue;
    }
    const groupKey = kind === 'email'
      ? `email:${canonical(splitPrefix(leaf.value).rest)}`
      : `secret:${leaf.value}`;
    let group = groups.get(groupKey);
    if (group === undefined) {
      group = {
        id: `v${orderedGroups.length + 1}`,
        kind,
        key: groupKey,
        canonical: kind === 'email' ? canonical(splitPrefix(leaf.value).rest) : DROPPED,
        leaves: [],
      };
      groups.set(groupKey, group);
      orderedGroups.push(group);
    }
    group.leaves.push(leaf);
  }

  const standIns: StandIn[] = [];
  const sourceEmails = new Set(
    orderedGroups.filter((group) => group.kind === 'email').map((group) => group.canonical),
  );
  let transformed = structuredClone(raw);
  for (const group of orderedGroups) {
    const standIn = makeStandIn(group, options.key, standIns, sourceEmails);
    standIns.push(standIn);
    for (const leaf of group.leaves) {
      const copy: StandInCopy = {
        path: leaf.path,
        role: leaf.role as CopyRole,
        value: standIn.kind === 'email'
          ? applyShape(standIn.canonical, copyShapeOf(leaf.value, 'email'), 'email')
          : DROPPED,
        shape: standIn.kind === 'email' ? copyShapeOf(leaf.value, 'email') : null,
      };
      standIn.copies.push(copy);
      transformed = setAtPath(transformed, leaf.path, copy.value);
    }
  }

  const fingerprints: Capsule['fingerprints'] = {};
  for (const leaf of leaves) {
    if (!/^request\.body($|\.|\[)/u.test(leaf.path) || leaf.kind === undefined) {
      continue;
    }
    if (leaf.kind === 'email') {
      fingerprints[leaf.path] = fingerprint(leaf.value, 'email');
    } else if (leaf.kind === 'text') {
      fingerprints[leaf.path] = fingerprint(leaf.value, 'text');
    } else if (leaf.kind === 'amount') {
      fingerprints[leaf.path] = fingerprint(leaf.value, 'number-like');
    }
  }

  return {
    v: transformed.v,
    ref: transformed.ref,
    traceId: transformed.traceId,
    spanId: transformed.spanId,
    app: transformed.app,
    status: transformed.status,
    trigger: transformed.trigger,
    createdAt: transformed.createdAt,
    expiresAt: transformed.expiresAt,
    hiddenAfter: transformed.hiddenAfter,
    gitSha: transformed.gitSha,
    instant: transformed.instant,
    request: transformed.request,
    response: transformed.response,
    signature: transformed.signature,
    site: transformed.site,
    labels: transformed.labels,
    standIns,
    fingerprints,
    dbTape: transformed.dbTape,
    probes: transformed.probes,
    sceneFacts: transformed.sceneFacts,
    expectation: transformed.expectation,
    logs: transformed.logs,
  };
}

interface Leaf {
  path: string;
  value: string;
  fieldName: string;
  role: LeafRole;
  kind?: ValueKind;
}

interface Group {
  id: string;
  kind: ValueKind;
  key: string;
  canonical: string;
  leaves: Leaf[];
}

function walk(value: unknown, path: string, fieldName: string, leaves: Leaf[]): void {
  if (typeof value === 'string') {
    const role = leafRoleOf(path);
    if (role !== 'structural') {
      leaves.push({ path, value, fieldName, role });
    }
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item, index) => walk(item, `${path}[${index}]`, fieldName, leaves));
    return;
  }
  if (typeof value === 'object' && value !== null) {
    for (const [key, item] of Object.entries(value)) {
      walk(item, `${path}${pathSegment(key)}`, key, leaves);
    }
  }
}

function pathSegment(key: string): string {
  return /^[A-Za-z_$][A-Za-z0-9_$]*$/u.test(key) ? `.${key}` : `[${JSON.stringify(key)}]`;
}

function makeStandIn(
  group: Group,
  key: Uint8Array,
  existing: StandIn[],
  sourceEmails: Set<string>,
): StandIn {
  if (group.kind !== 'email') {
    return {
      id: group.id,
      kind: 'secret',
      canonical: DROPPED,
      kept: [...STAND_IN_KEPT.secret],
      notKept: [...STAND_IN_NOT_KEPT.secret],
      copies: [],
    };
  }

  const originalDomain = group.canonical.slice(group.canonical.lastIndexOf('@') + 1);
  for (let attempt = 0; attempt <= 20; attempt += 1) {
    const suffix = attempt === 0 ? '' : `|${attempt}`;
    const seed = createHmac('sha256', key).update(`email|${group.canonical}${suffix}`).digest();
    const candidate = emailStandIn(group.canonical, seed);
    const candidateDomain = candidate.slice(candidate.lastIndexOf('@') + 1);
    const claimed = candidate === group.canonical
      || candidateDomain === originalDomain
      || sourceEmails.has(candidate)
      || existing.some((standIn) => standIn.canonical === candidate);
    if (!claimed) {
      return {
        id: group.id,
        kind: 'email',
        canonical: candidate,
        kept: [...STAND_IN_KEPT.email],
        notKept: [...STAND_IN_NOT_KEPT.email],
        copies: [],
      };
    }
  }
  return {
    id: group.id,
    kind: 'secret',
    canonical: DROPPED,
    kept: [...STAND_IN_KEPT.secret],
    notKept: [...STAND_IN_NOT_KEPT.secret],
    copies: [],
  };
}
