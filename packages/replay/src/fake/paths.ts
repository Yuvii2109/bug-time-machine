// Paths in the grammar of CONTRACTS 3.5.1: property names joined by ".", array indexes as "[n]",
// other property names as ["name"] (a JSON string).

type Step = string | number;

const FIRST_NAME_RE = /[A-Za-z_$][A-Za-z0-9_$]*/y;
const STEP_RE = /\.([A-Za-z_$][A-Za-z0-9_$]*)|\[(\d+)\]|\[("(?:[^"\\]|\\.)*")\]/y;

function parsePath(path: string): Step[] | null {
  const steps: Step[] = [];
  let at = 0;
  FIRST_NAME_RE.lastIndex = 0;
  const first = FIRST_NAME_RE.exec(path);
  if (first !== null) {
    steps.push(first[0]);
    at = first[0].length;
  }
  while (at < path.length) {
    STEP_RE.lastIndex = at;
    const match = STEP_RE.exec(path);
    if (match === null) return null;
    const [whole, name, index, quoted] = match;
    if (name !== undefined) {
      steps.push(name);
    } else if (index !== undefined) {
      steps.push(Number(index));
    } else if (quoted !== undefined) {
      let parsed: unknown;
      try {
        parsed = JSON.parse(quoted);
      } catch {
        return null;
      }
      if (typeof parsed !== 'string') return null;
      steps.push(parsed);
    }
    at += whole.length;
  }
  return steps.length === 0 ? null : steps;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function has(container: unknown, step: Step): boolean {
  if (typeof step === 'number') return Array.isArray(container) && step < container.length;
  return isRecord(container) && Object.hasOwn(container, step);
}

function child(container: unknown, step: Step): unknown {
  if (!has(container, step)) return undefined;
  return typeof step === 'number' ? (container as unknown[])[step] : (container as Record<string, unknown>)[step];
}

export function getAtPath(root: unknown, path: string): unknown {
  const steps = parsePath(path);
  if (steps === null) return undefined;
  let node = root;
  for (const step of steps) {
    if (!has(node, step)) return undefined;
    node = child(node, step);
  }
  return node;
}

/** Returns a structuredClone of root with the leaf at path replaced. Never changes root, and never adds a
 * property or an array entry: when the path does not exist, the clone is returned unchanged (absent stays absent). */
export function setAtPath<T>(root: T, path: string, value: string): T {
  const copy = structuredClone(root);
  const steps = parsePath(path);
  if (steps === null) return copy;
  let node: unknown = copy;
  for (const step of steps.slice(0, -1)) {
    if (!has(node, step)) return copy;
    node = child(node, step);
  }
  const last = steps[steps.length - 1];
  if (last === undefined || !has(node, last)) return copy;
  if (typeof last === 'number') {
    (node as unknown[])[last] = value;
  } else {
    (node as Record<string, unknown>)[last] = value;
  }
  return copy;
}
