import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const LOCAL = join(import.meta.dirname, '../src/local.ts');

/** Runs `npm run causes`'s script with these arguments, in a child process, and returns its exit code and stderr. */
function causes(args: string[]): { status: number | null; stderr: string } {
  const run = spawnSync(process.execPath, [LOCAL, ...args], { encoding: 'utf8' });
  return { status: run.status, stderr: run.stderr };
}

/** A temporary file holding `content`; the folder is removed when the test ends. */
function tempFile(t: { after: (fn: () => void) => void }, content: string): string {
  const dir = mkdtempSync(join(tmpdir(), 'btm-causes-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, 'capsule.json');
  writeFileSync(file, content);
  return file;
}

test('causes with no arguments prints the usage line and exits 2', () => {
  assert.deepEqual(causes([]), { status: 2, stderr: 'causes: usage: npm run causes -- <capsule.json> [--json]\n' });
});

test('causes on a file that is not JSON prints cannot read and exits 2', (t) => {
  const file = tempFile(t, '{bad');
  assert.deepEqual(causes([file]), { status: 2, stderr: `causes: cannot read ${file}\n` });
});

test('causes on a file whose JSON is not an object prints cannot read and exits 2', (t) => {
  for (const content of ['null', '[]', '42']) {
    const file = tempFile(t, content);
    assert.deepEqual(causes([file]), { status: 2, stderr: `causes: cannot read ${file}\n` }, content);
  }
});
