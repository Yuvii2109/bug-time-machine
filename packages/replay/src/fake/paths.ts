export function getAtPath(root: unknown, path: string): unknown {
  const steps = parsePath(path);
  if (steps === null) {
    return undefined;
  }
  let current: unknown = root;
  for (const step of steps) {
    if (!hasOwnStep(current, step)) {
      return undefined;
    }
    current = current[step];
  }
  return current;
}

export function setAtPath<T>(root: T, path: string, value: string): T {
  const copy = structuredClone(root);
  const steps = parsePath(path);
  if (steps === null || steps.length === 0) {
    return copy;
  }
  let current: unknown = copy;
  for (const step of steps.slice(0, -1)) {
    if (!hasOwnStep(current, step)) {
      return copy;
    }
    current = current[step];
  }
  const last = steps[steps.length - 1];
  if (last !== undefined && hasOwnStep(current, last)) {
    current[last] = value;
  }
  return copy;
}

function hasOwnStep(value: unknown, step: string): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  if (Array.isArray(value) && !/^\d+$/u.test(step)) {
    return false;
  }
  return Object.hasOwn(value, step);
}

function parsePath(path: string): string[] | null {
  const steps: string[] = [];
  let index = 0;
  while (index < path.length) {
    if (index === 0 || path[index - 1] === '.') {
      const property = /^[A-Za-z_$][A-Za-z0-9_$]*/u.exec(path.slice(index));
      if (property === null) {
        return null;
      }
      steps.push(property[0]);
      index += property[0].length;
      continue;
    }
    if (path[index] === '[') {
      const numeric = /^\[(\d+)\]/u.exec(path.slice(index));
      if (numeric !== null) {
        const key = numeric[1];
        if (key === undefined) {
          return null;
        }
        steps.push(key);
        index += numeric[0].length;
        continue;
      }
      const quoted = /^\[("(?:[^"\\]|\\.)*")\]/u.exec(path.slice(index));
      if (quoted !== null) {
        const encoded = quoted[1];
        if (encoded === undefined) {
          return null;
        }
        let decoded: unknown;
        try {
          decoded = JSON.parse(encoded);
        } catch {
          return null;
        }
        if (typeof decoded !== 'string') {
          return null;
        }
        steps.push(decoded);
        index += quoted[0].length;
        continue;
      }
    }
    if (path[index] === '.') {
      if (index + 1 === path.length) {
        return null;
      }
      index += 1;
      continue;
    }
    return null;
  }
  return steps;
}
