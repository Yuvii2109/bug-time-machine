import type { FlipId, PropertyId } from '@btm/shared';

export interface NumberFlip { id: FlipId; label: string; apply: (value: string) => string }

// A-T16b rule 1: "the digits" is the value with every ',' and space removed.
function digitsOf(value: string): string {
  return value.replace(/[, ]/gu, '');
}

function westernGroups(digits: string): string[] {
  const groups: string[] = [];
  for (let end = digits.length; end > 0; end -= 3) groups.unshift(digits.slice(Math.max(0, end - 3), end));
  return groups;
}

function indianGroups(digits: string): string[] {
  const groups = [digits.slice(-3)];
  for (let end = digits.length - 3; end > 0; end -= 2) groups.unshift(digits.slice(Math.max(0, end - 2), end));
  return groups;
}

function regrouped(value: string, groupsOf: (digits: string) => string[], separator: string): string {
  const digits = digitsOf(value);
  return /^\d+$/u.test(digits) ? groupsOf(digits).join(separator) : value;
}

export const NUMBER_FLIPS: readonly NumberFlip[] = [
  { id: 'strip-commas', label: 'Without commas', apply: (value) => value.replace(/,/gu, '') },
  { id: 'western-grouping', label: 'Western grouping', apply: (value) => regrouped(value, westernGroups, ',') },
  { id: 'indian-grouping', label: 'Indian grouping', apply: (value) => regrouped(value, indianGroups, ',') },
  { id: 'space-separators', label: 'Spaces as separators', apply: (value) => regrouped(value, westernGroups, ' ') },
  { id: 'rupee-prefix', label: '₹ prefix', apply: (value) => (value.startsWith('₹') ? value : `₹${value}`) },
  { id: 'add-decimals', label: 'With .00', apply: (value) => (value.includes('.') ? value : `${digitsOf(value)}.00`) },
];

export function numberPropertiesOf(value: string): PropertyId[] {
  const properties: PropertyId[] = [];
  if (/\d[, ]\d/u.test(value)) properties.push('group-separator');
  if (value.trimStart().startsWith('₹')) properties.push('rupee-prefix');
  if (/\.\d/u.test(value)) properties.push('decimals');
  return properties;
}
