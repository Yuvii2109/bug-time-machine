import type { Target } from '@btm/shared';

export interface TargetSource { readonly tagName: string; getAttribute(name: string): string | null }

// A missing or empty attribute counts as missing.
function attr(el: TargetSource, name: string): string | null {
  const value = el.getAttribute(name);
  return value === null || value === '' ? null : value;
}

function roleOf(el: TargetSource): string {
  const role = attr(el, 'role');
  if (role !== null) return role;
  switch (el.tagName.toLowerCase()) {
    case 'input': {
      const type = attr(el, 'type')?.toLowerCase();
      if (type === 'submit') return 'button';
      if (type === 'checkbox') return 'checkbox';
      return 'textbox';
    }
    case 'textarea':
      return 'textbox';
    case 'button':
      return 'button';
    case 'a':
      return 'link';
    case 'select':
      return 'combobox';
    default:
      return 'generic';
  }
}

// CONTRACTS 3.3 and W3: the label is only ever aria-label (never text content, value, placeholder or data-btm-label).
export function targetOf(el: TargetSource): Target {
  return {
    role: roleOf(el),
    label: attr(el, 'aria-label') ?? '(unlabelled)',
    name: attr(el, 'name'),
    testId: attr(el, 'data-testid'),
  };
}
