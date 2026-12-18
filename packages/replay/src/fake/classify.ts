import { EMAIL_RE, ID_VALUE_RES, SECRET_FIELD_RE } from '@btm/shared';
import type { ValueKind } from '@btm/shared';
import { splitPrefix } from './canonical.ts';

export type LeafRole = 'input' | 'lookup' | 'stored' | 'structural';

export function leafRoleOf(path: string): LeafRole {
  if (/^request\.body($|\.|\[)/u.test(path)
    || /^request\.pathParameters(?:\.[^.[]+|\["[^"]+"\])$/u.test(path)) {
    return 'input';
  }
  if (/^dbTape\[\d+\]\.input\.(?:Key|ExpressionAttributeValues)(?:\.[^.[]+|\["[^"]+"\])$/u.test(path)
    || /^probes\[\d+\]\.key(?:\.[^.[]+|\["[^"]+"\])$/u.test(path)) {
    return 'lookup';
  }
  if (/^dbTape\[\d+\]\.input\.Item($|\.|\[)/u.test(path)
    || /^dbTape\[\d+\]\.outcome\.item($|\.|\[)/u.test(path)
    || /^dbTape\[\d+\]\.outcome\.items\[\d+\]($|\.|\[)/u.test(path)
    || /^probes\[\d+\]\.item(?:\.[^.[]+|\["[^"]+"\])$/u.test(path)) {
    return 'stored';
  }
  return 'structural';
}

export function classifyLeaf(fieldName: string, value: string, valueKinds?: Record<string, ValueKind>): ValueKind {
  if (SECRET_FIELD_RE.test(fieldName)) {
    return 'secret';
  }
  const declaredKind = valueKinds !== undefined && Object.hasOwn(valueKinds, fieldName) ? valueKinds[fieldName] : undefined;
  if (declaredKind !== undefined) {
    return declaredKind;
  }
  const { rest } = splitPrefix(value);
  if (rest === '' || ID_VALUE_RES.some((pattern) => pattern.test(rest))) {
    return 'id';
  }
  if (EMAIL_RE.test(rest.normalize('NFC').trim())) {
    return 'email';
  }
  return 'text';
}
