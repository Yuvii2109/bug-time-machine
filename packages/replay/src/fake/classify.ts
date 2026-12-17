import type { CopyRole, ValueKind } from '@btm/shared';
import { EMAIL_RE, ID_VALUE_RES, SECRET_FIELD_RE } from '@btm/shared';
import { splitPrefix } from './canonical.ts';

export type LeafRole = CopyRole | 'structural';

// CONTRACTS 4.4, copied exactly. The first matching regex wins.
const ROLE_RES: readonly (readonly [RegExp, CopyRole])[] = [
  [/^request\.body($|\.|\[)/, 'input'],
  [/^request\.pathParameters(?:\.[^.[]+|\["[^"]+"\])$/, 'input'],
  [/^dbTape\[\d+\]\.input\.(?:Key|ExpressionAttributeValues)(?:\.[^.[]+|\["[^"]+"\])$/, 'lookup'],
  [/^probes\[\d+\]\.key(?:\.[^.[]+|\["[^"]+"\])$/, 'lookup'],
  [/^dbTape\[\d+\]\.input\.Item($|\.|\[)/, 'stored'],
  [/^dbTape\[\d+\]\.outcome\.item($|\.|\[)/, 'stored'],
  [/^dbTape\[\d+\]\.outcome\.items\[\d+\]($|\.|\[)/, 'stored'],
  [/^probes\[\d+\]\.item(?:\.[^.[]+|\["[^"]+"\])$/, 'stored'],
];

export function leafRoleOf(path: string): LeafRole {
  for (const [re, role] of ROLE_RES) {
    if (re.test(path)) return role;
  }
  return 'structural';
}

export function classifyLeaf(fieldName: string, value: string, valueKinds?: Record<string, ValueKind>): ValueKind {
  if (SECRET_FIELD_RE.test(fieldName)) return 'secret';
  const given = valueKinds !== undefined && Object.hasOwn(valueKinds, fieldName) ? valueKinds[fieldName] : undefined;
  if (given !== undefined) return given;
  const { rest } = splitPrefix(value);
  if (rest === '' || ID_VALUE_RES.some((re) => re.test(rest))) return 'id';
  if (EMAIL_RE.test(rest.normalize('NFC').trim())) return 'email';
  return 'text';
}
