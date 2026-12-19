import { fingerprint, fingerprintsMatch, stepText } from '@btm/shared';
import type { Capsule, Episode, Step, Target } from '@btm/shared';

function L(value: unknown): string {
  return JSON.stringify(value);
}

// Text from an episode is untrusted: a line break would end a // comment and run as spec code.
function oneLine(text: string): string {
  return text.replace(/[\r\n\u2028\u2029]/g, ' ');
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function locatorFor(target: Target): string | null {
  if (target.role !== 'generic') {
    return `page.getByRole(${L(target.role)}, { name: ${L(target.label)}, exact: true })`;
  }
  if (target.testId !== null) {
    return `page.getByTestId(${L(target.testId)})`;
  }
  return null;
}

export function standInValues(capsule: Capsule): Record<string, string> {
  if (!isPlainObject(capsule.request.body)) return {};
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(capsule.request.body)) {
    if (typeof value === 'string') out[key] = value;
  }
  return out;
}

function clickLeadsToTrigger(index: number, episode: Episode): boolean {
  const next = episode.steps[index + 1];
  return (
    next !== undefined &&
    next.kind === 'request' &&
    episode.trigger.kind === 'request' &&
    next.spanId === episode.trigger.spanId
  );
}

export function lineForStep(
  step: Step,
  index: number,
  episode: Episode,
  values: Record<string, string>,
): string[] {
  if (step.kind === 'nav') {
    const firstNavIndex = episode.steps.findIndex((s) => s.kind === 'nav');
    if (index === firstNavIndex) {
      const targetRoute = step.route.includes(':') ? '/' : step.route;
      return [`  await page.goto(${L(`http://localhost:5173/#${targetRoute}`)});`];
    }
    return [`  // opened ${oneLine(step.route)}`];
  }

  if (step.kind === 'click') {
    const loc = locatorFor(step.target);
    if (loc === null) return [`  // cannot find "${oneLine(step.target.label)}" on the page`];
    if (clickLeadsToTrigger(index, episode) && episode.trigger.kind === 'request') {
      return [
        `  const responsePromise = page.waitForResponse((r) => new URL(r.url()).pathname === ${L(episode.trigger.route)} && r.request().method() === ${L(episode.trigger.method)});`,
        `  await ${loc}.click();`,
        '  const response = await responsePromise;',
      ];
    }
    return [`  await ${loc}.click();`];
  }

  if (step.kind === 'input') {
    const label = step.target.label;
    const shown = oneLine(label);
    if (step.secret !== null) return [`  // skipped a secret field (${shown})`];
    const name = step.target.name;
    const value = name !== null && Object.hasOwn(values, name) ? values[name] : undefined;
    if (value === undefined) return [`  // no stand-in for "${shown}"`];
    if (step.fp === null || !fingerprintsMatch(fingerprint(value, step.fp.kind), step.fp)) {
      return [`  // stand-in for "${shown}" does not match the typed shape`];
    }
    return [`  await page.getByLabel(${L(label)}, { exact: true }).fill(${L(value)});`];
  }

  return [`  // ${oneLine(stepText(step))}`];
}

export function specLines(episode: Episode, capsule: Capsule): string[] {
  const values = standInValues(capsule);
  const header: string[] = [
    "import { test, expect } from '@playwright/test';",
    "import { writeFileSync } from 'node:fs';",
    'test.use({ launchOptions: { slowMo: 500 } });',
    `test(${L(`replay ${capsule.ref}`)}, async ({ page }) => {`,
  ];

  const body: string[] = [];
  let hasClickBeforeTrigger = false;
  for (const [i, step] of episode.steps.entries()) {
    if (step.kind === 'click' && clickLeadsToTrigger(i, episode)) {
      hasClickBeforeTrigger = true;
    }
    body.push(...lineForStep(step, i, episode, values));
  }

  const footer: string[] =
    episode.trigger.kind === 'request' && hasClickBeforeTrigger
      ? [
          `  writeFileSync(${L(`.btm/${capsule.ref}.result.json`)}, JSON.stringify({ status: response.status() }));`,
          '});',
        ]
      : ['  // no request trigger: nothing to compare', '});'];

  return [...header, ...body, ...footer];
}
