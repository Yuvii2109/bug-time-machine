import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import fc from 'fast-check';
import { fingerprint, fingerprintsMatch } from '../src/fingerprint.ts';
import type { Fingerprint } from '../src/types.ts';

// Rows F1 to F24 and M1 to M5 (CONTRACTS 4.1), FE1 to FE46 and ME1 to ME12 (PLAN-B card B-T01a).

const NUMBER_LIKE_KEYS = ['grouping', 'numberResult', 'parseFloatResult'] as const;

/** Asserts every column of one F or FE row. A number-like key the row lists as (absent) must not be present at all. */
function assertColumns(fp: Fingerprint, expected: Fingerprint): void {
  assert.equal(fp.v, expected.v, 'v');
  assert.equal(fp.kind, expected.kind, 'kind');
  assert.equal(fp.codePoints, expected.codePoints, 'codePoints');
  assert.equal(fp.graphemes, expected.graphemes, 'graphemes');
  assert.equal(fp.utf16, expected.utf16, 'utf16');
  assert.equal(fp.utf8Bytes, expected.utf8Bytes, 'utf8Bytes');
  assert.equal(fp.letters, expected.letters, 'letters');
  assert.equal(fp.capitals, expected.capitals, 'capitals');
  assert.equal(fp.digits, expected.digits, 'digits');
  assert.equal(fp.casePattern, expected.casePattern, 'casePattern');
  assert.equal(fp.shape, expected.shape, 'shape');
  assert.equal(fp.leadingSpaces, expected.leadingSpaces, 'leadingSpaces');
  assert.equal(fp.trailingSpaces, expected.trailingSpaces, 'trailingSpaces');
  assert.equal(fp.innerSpaces, expected.innerSpaces, 'innerSpaces');
  assert.equal(fp.nbsp, expected.nbsp, 'nbsp');
  assert.equal(fp.zeroWidth, expected.zeroWidth, 'zeroWidth');
  assert.deepEqual(fp.scripts, expected.scripts, 'scripts');
  assert.equal(fp.mixedScript, expected.mixedScript, 'mixedScript');
  assert.equal(fp.normalization, expected.normalization, 'normalization');
  assert.equal(fp.maxCodePoint, expected.maxCodePoint, 'maxCodePoint');
  assert.equal(fp.codePointClass, expected.codePointClass, 'codePointClass');
  assert.equal(fp.commas, expected.commas, 'commas');
  assert.equal(fp.dots, expected.dots, 'dots');
  for (const key of NUMBER_LIKE_KEYS) {
    if (key in expected) {
      assert.equal(fp[key], expected[key], key);
    } else {
      assert.equal(key in fp, false, `${key} must be absent`);
    }
  }
}

/** F23 and F24 only: reads the 8.1 capsule sample when called, never at module load (missing until Y-T01b). */
function heroSampleEmailFingerprint(): Fingerprint | undefined {
  const path = fileURLToPath(new URL('../../../fixtures/capsules/hero.sample.json', import.meta.url));
  const capsule = JSON.parse(readFileSync(path, 'utf8')) as { fingerprints: Record<string, Fingerprint> };
  return capsule.fingerprints['request.body.email'];
}

test('F1', () => {
  assertColumns(fingerprint('Tanvi.Rathod@Outlook.com', 'email'), {
    v: 1, kind: 'email', codePoints: 24, graphemes: 24, utf16: 24, utf8Bytes: 24,
    letters: 21, capitals: 3, digits: 0, casePattern: 'Title', shape: 'Xx+.Xx+@Xx+.x+',
    leadingSpaces: 0, trailingSpaces: 0, innerSpaces: 0, nbsp: 0, zeroWidth: 0,
    scripts: ['Latin'], mixedScript: false, normalization: 'ascii',
    maxCodePoint: 118, codePointClass: 'ascii', commas: 0, dots: 2,
  });
});

test('F2', () => {
  assertColumns(fingerprint('tanvi_rathod+news@example.org', 'email'), {
    v: 1, kind: 'email', codePoints: 29, graphemes: 29, utf16: 29, utf8Bytes: 29,
    letters: 25, capitals: 0, digits: 0, casePattern: 'lower', shape: 'x+\\_x+\\+x+@x+.x+',
    leadingSpaces: 0, trailingSpaces: 0, innerSpaces: 0, nbsp: 0, zeroWidth: 0,
    scripts: ['Latin'], mixedScript: false, normalization: 'ascii',
    maxCodePoint: 120, codePointClass: 'ascii', commas: 0, dots: 1,
  });
});

test('F3', () => {
  assertColumns(fingerprint('TEST.USER@EXAMPLE.COM', 'email'), {
    v: 1, kind: 'email', codePoints: 21, graphemes: 21, utf16: 21, utf8Bytes: 21,
    letters: 18, capitals: 18, digits: 0, casePattern: 'UPPER', shape: 'X+.X+@X+.X+',
    leadingSpaces: 0, trailingSpaces: 0, innerSpaces: 0, nbsp: 0, zeroWidth: 0,
    scripts: ['Latin'], mixedScript: false, normalization: 'ascii',
    maxCodePoint: 88, codePointClass: 'ascii', commas: 0, dots: 2,
  });
});

test('F4', () => {
  assertColumns(fingerprint('teSt.user@example.com', 'email'), {
    v: 1, kind: 'email', codePoints: 21, graphemes: 21, utf16: 21, utf8Bytes: 21,
    letters: 18, capitals: 1, digits: 0, casePattern: 'mixed', shape: 'x+Xx.x+@x+.x+',
    leadingSpaces: 0, trailingSpaces: 0, innerSpaces: 0, nbsp: 0, zeroWidth: 0,
    scripts: ['Latin'], mixedScript: false, normalization: 'ascii',
    maxCodePoint: 120, codePointClass: 'ascii', commas: 0, dots: 2,
  });
});

test('F5', () => {
  assertColumns(fingerprint(' test.user@example.com ', 'email'), {
    v: 1, kind: 'email', codePoints: 23, graphemes: 23, utf16: 23, utf8Bytes: 23,
    letters: 18, capitals: 0, digits: 0, casePattern: 'lower', shape: '_x+.x+@x+.x+_',
    leadingSpaces: 1, trailingSpaces: 1, innerSpaces: 0, nbsp: 0, zeroWidth: 0,
    scripts: ['Latin'], mixedScript: false, normalization: 'ascii',
    maxCodePoint: 120, codePointClass: 'ascii', commas: 0, dots: 2,
  });
});

test('F6', () => {
  assertColumns(fingerprint('test\u00A0user@example.com', 'email'), {
    v: 1, kind: 'email', codePoints: 21, graphemes: 21, utf16: 21, utf8Bytes: 22,
    letters: 18, capitals: 0, digits: 0, casePattern: 'lower', shape: 'x+_x+@x+.x+',
    leadingSpaces: 0, trailingSpaces: 0, innerSpaces: 1, nbsp: 1, zeroWidth: 0,
    scripts: ['Latin'], mixedScript: false, normalization: 'NFC',
    maxCodePoint: 160, codePointClass: 'latin1', commas: 0, dots: 1,
  });
});

test('F7', () => {
  assertColumns(fingerprint('test\u200Buser@example.com', 'email'), {
    v: 1, kind: 'email', codePoints: 21, graphemes: 21, utf16: 21, utf8Bytes: 23,
    letters: 18, capitals: 0, digits: 0, casePattern: 'lower', shape: 'x+zx+@x+.x+',
    leadingSpaces: 0, trailingSpaces: 0, innerSpaces: 0, nbsp: 0, zeroWidth: 1,
    scripts: ['Latin'], mixedScript: false, normalization: 'NFC',
    maxCodePoint: 8203, codePointClass: 'above-latin1', commas: 0, dots: 1,
  });
});

test('F8', () => {
  assertColumns(fingerprint('p\u0430ypal@example.com', 'email'), {
    v: 1, kind: 'email', codePoints: 18, graphemes: 18, utf16: 18, utf8Bytes: 19,
    letters: 16, capitals: 0, digits: 0, casePattern: 'lower', shape: 'x+@x+.x+',
    leadingSpaces: 0, trailingSpaces: 0, innerSpaces: 0, nbsp: 0, zeroWidth: 0,
    scripts: ['Latin', 'Cyrillic'], mixedScript: true, normalization: 'NFC',
    maxCodePoint: 1072, codePointClass: 'above-latin1', commas: 0, dots: 1,
  });
});

test('F9', () => {
  assertColumns(fingerprint('', 'email'), {
    v: 1, kind: 'email', codePoints: 0, graphemes: 0, utf16: 0, utf8Bytes: 0,
    letters: 0, capitals: 0, digits: 0, casePattern: 'none', shape: '',
    leadingSpaces: 0, trailingSpaces: 0, innerSpaces: 0, nbsp: 0, zeroWidth: 0,
    scripts: [], mixedScript: false, normalization: 'ascii',
    maxCodePoint: 0, codePointClass: 'ascii', commas: 0, dots: 0,
  });
});

test('F10', () => {
  assertColumns(fingerprint('1,00,000', 'number-like'), {
    v: 1, kind: 'number-like', codePoints: 8, graphemes: 8, utf16: 8, utf8Bytes: 8,
    letters: 0, capitals: 0, digits: 6, casePattern: 'none', shape: '9,9+,9+',
    leadingSpaces: 0, trailingSpaces: 0, innerSpaces: 0, nbsp: 0, zeroWidth: 0,
    scripts: [], mixedScript: false, normalization: 'ascii',
    maxCodePoint: 49, codePointClass: 'ascii', commas: 2, dots: 0,
    grouping: 'indian', numberResult: 'NaN', parseFloatResult: '1',
  });
});

test('F11', () => {
  assertColumns(fingerprint('721,794', 'number-like'), {
    v: 1, kind: 'number-like', codePoints: 7, graphemes: 7, utf16: 7, utf8Bytes: 7,
    letters: 0, capitals: 0, digits: 6, casePattern: 'none', shape: '9+,9+',
    leadingSpaces: 0, trailingSpaces: 0, innerSpaces: 0, nbsp: 0, zeroWidth: 0,
    scripts: [], mixedScript: false, normalization: 'ascii',
    maxCodePoint: 57, codePointClass: 'ascii', commas: 1, dots: 0,
    grouping: 'western', numberResult: 'NaN', parseFloatResult: '721',
  });
});

test('F12', () => {
  assertColumns(fingerprint('100000', 'number-like'), {
    v: 1, kind: 'number-like', codePoints: 6, graphemes: 6, utf16: 6, utf8Bytes: 6,
    letters: 0, capitals: 0, digits: 6, casePattern: 'none', shape: '9+',
    leadingSpaces: 0, trailingSpaces: 0, innerSpaces: 0, nbsp: 0, zeroWidth: 0,
    scripts: [], mixedScript: false, normalization: 'ascii',
    maxCodePoint: 49, codePointClass: 'ascii', commas: 0, dots: 0,
    grouping: 'none', numberResult: '100000', parseFloatResult: '100000',
  });
});

test('F13', () => {
  assertColumns(fingerprint('1 00 000', 'number-like'), {
    v: 1, kind: 'number-like', codePoints: 8, graphemes: 8, utf16: 8, utf8Bytes: 8,
    letters: 0, capitals: 0, digits: 6, casePattern: 'none', shape: '9_9+_9+',
    leadingSpaces: 0, trailingSpaces: 0, innerSpaces: 2, nbsp: 0, zeroWidth: 0,
    scripts: [], mixedScript: false, normalization: 'ascii',
    maxCodePoint: 49, codePointClass: 'ascii', commas: 0, dots: 0,
    grouping: 'spaces', numberResult: 'NaN', parseFloatResult: '1',
  });
});

test('F14', () => {
  assertColumns(fingerprint('\u20B91,00,000', 'number-like'), {
    v: 1, kind: 'number-like', codePoints: 9, graphemes: 9, utf16: 9, utf8Bytes: 11,
    letters: 0, capitals: 0, digits: 6, casePattern: 'none', shape: '₹9,9+,9+',
    leadingSpaces: 0, trailingSpaces: 0, innerSpaces: 0, nbsp: 0, zeroWidth: 0,
    scripts: [], mixedScript: false, normalization: 'NFC',
    maxCodePoint: 8377, codePointClass: 'above-latin1', commas: 2, dots: 0,
    grouping: 'indian', numberResult: 'NaN', parseFloatResult: 'NaN',
  });
});

test('F15', () => {
  assertColumns(fingerprint('12,34', 'number-like'), {
    v: 1, kind: 'number-like', codePoints: 5, graphemes: 5, utf16: 5, utf8Bytes: 5,
    letters: 0, capitals: 0, digits: 4, casePattern: 'none', shape: '9+,9+',
    leadingSpaces: 0, trailingSpaces: 0, innerSpaces: 0, nbsp: 0, zeroWidth: 0,
    scripts: [], mixedScript: false, normalization: 'ascii',
    maxCodePoint: 52, codePointClass: 'ascii', commas: 1, dots: 0,
    grouping: 'irregular', numberResult: 'NaN', parseFloatResult: '12',
  });
});

test('F16', () => {
  assertColumns(fingerprint('राहुल शर्मा', 'text'), {
    v: 1, kind: 'text', codePoints: 11, graphemes: 6, utf16: 11, utf8Bytes: 31,
    letters: 6, capitals: 0, digits: 0, casePattern: 'none', shape: 'amama_a+mam',
    leadingSpaces: 0, trailingSpaces: 0, innerSpaces: 1, nbsp: 0, zeroWidth: 0,
    scripts: ['Devanagari'], mixedScript: false, normalization: 'NFC',
    maxCodePoint: 2381, codePointClass: 'above-latin1', commas: 0, dots: 0,
  });
});

test('F17', () => {
  assertColumns(fingerprint('Jose\u0301', 'text'), {
    v: 1, kind: 'text', codePoints: 5, graphemes: 4, utf16: 5, utf8Bytes: 6,
    letters: 4, capitals: 1, digits: 0, casePattern: 'Title', shape: 'Xx+m',
    leadingSpaces: 0, trailingSpaces: 0, innerSpaces: 0, nbsp: 0, zeroWidth: 0,
    scripts: ['Latin'], mixedScript: false, normalization: 'NFD',
    maxCodePoint: 769, codePointClass: 'above-latin1', commas: 0, dots: 0,
  });
});

test('F18', () => {
  assertColumns(fingerprint('Jos\u00E9', 'text'), {
    v: 1, kind: 'text', codePoints: 4, graphemes: 4, utf16: 4, utf8Bytes: 5,
    letters: 4, capitals: 1, digits: 0, casePattern: 'Title', shape: 'Xx+',
    leadingSpaces: 0, trailingSpaces: 0, innerSpaces: 0, nbsp: 0, zeroWidth: 0,
    scripts: ['Latin'], mixedScript: false, normalization: 'NFC',
    maxCodePoint: 233, codePointClass: 'latin1', commas: 0, dots: 0,
  });
});

test('F19', () => {
  assertColumns(fingerprint('\u0141ukasz', 'text'), {
    v: 1, kind: 'text', codePoints: 6, graphemes: 6, utf16: 6, utf8Bytes: 7,
    letters: 6, capitals: 1, digits: 0, casePattern: 'Title', shape: 'Xx+',
    leadingSpaces: 0, trailingSpaces: 0, innerSpaces: 0, nbsp: 0, zeroWidth: 0,
    scripts: ['Latin'], mixedScript: false, normalization: 'NFC',
    maxCodePoint: 321, codePointClass: 'above-latin1', commas: 0, dots: 0,
  });
});

test('F20', () => {
  assertColumns(fingerprint('Hi \u{1F44B}\u{1F3FD}', 'text'), {
    v: 1, kind: 'text', codePoints: 5, graphemes: 4, utf16: 7, utf8Bytes: 11,
    letters: 2, capitals: 1, digits: 0, casePattern: 'Title', shape: 'Xx_👋🏽',
    leadingSpaces: 0, trailingSpaces: 0, innerSpaces: 1, nbsp: 0, zeroWidth: 0,
    scripts: ['Latin'], mixedScript: false, normalization: 'NFC',
    maxCodePoint: 128075, codePointClass: 'above-latin1', commas: 0, dots: 0,
  });
});

test('F21', () => {
  assertColumns(fingerprint('  ', 'text'), {
    v: 1, kind: 'text', codePoints: 2, graphemes: 2, utf16: 2, utf8Bytes: 2,
    letters: 0, capitals: 0, digits: 0, casePattern: 'none', shape: '_+',
    leadingSpaces: 2, trailingSpaces: 0, innerSpaces: 0, nbsp: 0, zeroWidth: 0,
    scripts: [], mixedScript: false, normalization: 'ascii',
    maxCodePoint: 32, codePointClass: 'ascii', commas: 0, dots: 0,
  });
});

test('F22', () => {
  assertColumns(fingerprint('+91 98765 43210', 'text'), {
    v: 1, kind: 'text', codePoints: 15, graphemes: 15, utf16: 15, utf8Bytes: 15,
    letters: 0, capitals: 0, digits: 12, casePattern: 'none', shape: '\\+9+_9+_9+',
    leadingSpaces: 0, trailingSpaces: 0, innerSpaces: 2, nbsp: 0, zeroWidth: 0,
    scripts: [], mixedScript: false, normalization: 'ascii',
    maxCodePoint: 57, codePointClass: 'ascii', commas: 0, dots: 0,
  });
});

test('F23', () => {
  assert.deepEqual(fingerprint('Tanvi.Rathod@Outlook.com', 'email'), heroSampleEmailFingerprint());
});

test('F24', () => {
  assert.equal(
    JSON.stringify(fingerprint('Tanvi.Rathod@Outlook.com', 'email')),
    JSON.stringify(heroSampleEmailFingerprint()),
  );
});

test('M1', () => {
  assert.equal(
    fingerprintsMatch(fingerprint('Tanvi.Rathod@Outlook.com', 'email'), fingerprint('Ashok.Bhadra@Example.com', 'email')),
    true,
  );
});

test('M2', () => {
  assert.equal(
    fingerprintsMatch(fingerprint('Tanvi.Rathod@Outlook.com', 'email'), fingerprint('tanvi.rathod@outlook.com', 'email')),
    false,
  );
});

test('M3', () => {
  assert.equal(
    fingerprintsMatch(fingerprint('Jos\u00E9', 'text'), fingerprint('Jose\u0301', 'text')),
    false,
  );
});

test('M4', () => {
  assert.equal(
    fingerprintsMatch(fingerprint('Tanvi.Rathod@Outlook.com', 'email'), fingerprint('Tanvi.Rathod@Outlook.com', 'text')),
    false,
  );
});

test('M5', () => {
  fc.assert(
    fc.property(fc.string({ unit: 'binary' }), (s) => {
      assert.equal(fingerprintsMatch(fingerprint(s, 'text'), fingerprint(s, 'text')), true);
    }),
  );
});

test('FE1', () => {
  assertColumns(fingerprint('Tanvi.rathod@outlook.com', 'email'), {
    v: 1, kind: 'email', codePoints: 24, graphemes: 24, utf16: 24, utf8Bytes: 24,
    letters: 21, capitals: 1, digits: 0, casePattern: 'Title', shape: 'Xx+.x+@x+.x+',
    leadingSpaces: 0, trailingSpaces: 0, innerSpaces: 0, nbsp: 0, zeroWidth: 0,
    scripts: ['Latin'], mixedScript: false, normalization: 'ascii',
    maxCodePoint: 118, codePointClass: 'ascii', commas: 0, dots: 2,
  });
});

test('FE2', () => {
  assertColumns(fingerprint('tanvi.Rathod@outlook.com', 'email'), {
    v: 1, kind: 'email', codePoints: 24, graphemes: 24, utf16: 24, utf8Bytes: 24,
    letters: 21, capitals: 1, digits: 0, casePattern: 'Title', shape: 'x+.Xx+@x+.x+',
    leadingSpaces: 0, trailingSpaces: 0, innerSpaces: 0, nbsp: 0, zeroWidth: 0,
    scripts: ['Latin'], mixedScript: false, normalization: 'ascii',
    maxCodePoint: 118, codePointClass: 'ascii', commas: 0, dots: 2,
  });
});

test('FE3', () => {
  assertColumns(fingerprint('tanvi.rathod@Outlook.com', 'email'), {
    v: 1, kind: 'email', codePoints: 24, graphemes: 24, utf16: 24, utf8Bytes: 24,
    letters: 21, capitals: 1, digits: 0, casePattern: 'Title', shape: 'x+.x+@Xx+.x+',
    leadingSpaces: 0, trailingSpaces: 0, innerSpaces: 0, nbsp: 0, zeroWidth: 0,
    scripts: ['Latin'], mixedScript: false, normalization: 'ascii',
    maxCodePoint: 118, codePointClass: 'ascii', commas: 0, dots: 2,
  });
});

test('FE4', () => {
  assertColumns(fingerprint('Tanvi.Rathod@Outlook.Com', 'email'), {
    v: 1, kind: 'email', codePoints: 24, graphemes: 24, utf16: 24, utf8Bytes: 24,
    letters: 21, capitals: 4, digits: 0, casePattern: 'Title', shape: 'Xx+.Xx+@Xx+.Xx+',
    leadingSpaces: 0, trailingSpaces: 0, innerSpaces: 0, nbsp: 0, zeroWidth: 0,
    scripts: ['Latin'], mixedScript: false, normalization: 'ascii',
    maxCodePoint: 118, codePointClass: 'ascii', commas: 0, dots: 2,
  });
});

test('FE5', () => {
  assertColumns(fingerprint('TaNvi.rathod@outlook.com', 'email'), {
    v: 1, kind: 'email', codePoints: 24, graphemes: 24, utf16: 24, utf8Bytes: 24,
    letters: 21, capitals: 2, digits: 0, casePattern: 'mixed', shape: 'XxXx+.x+@x+.x+',
    leadingSpaces: 0, trailingSpaces: 0, innerSpaces: 0, nbsp: 0, zeroWidth: 0,
    scripts: ['Latin'], mixedScript: false, normalization: 'ascii',
    maxCodePoint: 118, codePointClass: 'ascii', commas: 0, dots: 2,
  });
});

test('FE6', () => {
  assertColumns(fingerprint('A@example.com', 'email'), {
    v: 1, kind: 'email', codePoints: 13, graphemes: 13, utf16: 13, utf8Bytes: 13,
    letters: 11, capitals: 1, digits: 0, casePattern: 'Title', shape: 'X@x+.x+',
    leadingSpaces: 0, trailingSpaces: 0, innerSpaces: 0, nbsp: 0, zeroWidth: 0,
    scripts: ['Latin'], mixedScript: false, normalization: 'ascii',
    maxCodePoint: 120, codePointClass: 'ascii', commas: 0, dots: 1,
  });
});

test('FE7', () => {
  assertColumns(fingerprint('AB@example.com', 'email'), {
    v: 1, kind: 'email', codePoints: 14, graphemes: 14, utf16: 14, utf8Bytes: 14,
    letters: 12, capitals: 2, digits: 0, casePattern: 'mixed', shape: 'X+@x+.x+',
    leadingSpaces: 0, trailingSpaces: 0, innerSpaces: 0, nbsp: 0, zeroWidth: 0,
    scripts: ['Latin'], mixedScript: false, normalization: 'ascii',
    maxCodePoint: 120, codePointClass: 'ascii', commas: 0, dots: 1,
  });
});

test('FE8', () => {
  assertColumns(fingerprint('Test.User@Example.com', 'email'), {
    v: 1, kind: 'email', codePoints: 21, graphemes: 21, utf16: 21, utf8Bytes: 21,
    letters: 18, capitals: 3, digits: 0, casePattern: 'Title', shape: 'Xx+.Xx+@Xx+.x+',
    leadingSpaces: 0, trailingSpaces: 0, innerSpaces: 0, nbsp: 0, zeroWidth: 0,
    scripts: ['Latin'], mixedScript: false, normalization: 'ascii',
    maxCodePoint: 120, codePointClass: 'ascii', commas: 0, dots: 2,
  });
});

test('FE9', () => {
  assertColumns(fingerprint("O'Brien", 'text'), {
    v: 1, kind: 'text', codePoints: 7, graphemes: 7, utf16: 7, utf8Bytes: 7,
    letters: 6, capitals: 2, digits: 0, casePattern: 'Title', shape: "X'Xx+",
    leadingSpaces: 0, trailingSpaces: 0, innerSpaces: 0, nbsp: 0, zeroWidth: 0,
    scripts: ['Latin'], mixedScript: false, normalization: 'ascii',
    maxCodePoint: 114, codePointClass: 'ascii', commas: 0, dots: 0,
  });
});

test('FE10', () => {
  assertColumns(fingerprint('McDonald', 'text'), {
    v: 1, kind: 'text', codePoints: 8, graphemes: 8, utf16: 8, utf8Bytes: 8,
    letters: 8, capitals: 2, digits: 0, casePattern: 'mixed', shape: 'XxXx+',
    leadingSpaces: 0, trailingSpaces: 0, innerSpaces: 0, nbsp: 0, zeroWidth: 0,
    scripts: ['Latin'], mixedScript: false, normalization: 'ascii',
    maxCodePoint: 111, codePointClass: 'ascii', commas: 0, dots: 0,
  });
});

test('FE11', () => {
  assertColumns(fingerprint('r2D2', 'text'), {
    v: 1, kind: 'text', codePoints: 4, graphemes: 4, utf16: 4, utf8Bytes: 4,
    letters: 2, capitals: 1, digits: 2, casePattern: 'Title', shape: 'x9X9',
    leadingSpaces: 0, trailingSpaces: 0, innerSpaces: 0, nbsp: 0, zeroWidth: 0,
    scripts: ['Latin'], mixedScript: false, normalization: 'ascii',
    maxCodePoint: 114, codePointClass: 'ascii', commas: 0, dots: 0,
  });
});

test('FE12', () => {
  assertColumns(fingerprint('Jose\u0301Luis', 'text'), {
    v: 1, kind: 'text', codePoints: 9, graphemes: 8, utf16: 9, utf8Bytes: 10,
    letters: 8, capitals: 2, digits: 0, casePattern: 'mixed', shape: 'Xx+mXx+',
    leadingSpaces: 0, trailingSpaces: 0, innerSpaces: 0, nbsp: 0, zeroWidth: 0,
    scripts: ['Latin'], mixedScript: false, normalization: 'NFD',
    maxCodePoint: 769, codePointClass: 'above-latin1', commas: 0, dots: 0,
  });
});

test('FE13', () => {
  assertColumns(fingerprint('\u01C5emal', 'text'), {
    v: 1, kind: 'text', codePoints: 5, graphemes: 5, utf16: 5, utf8Bytes: 6,
    letters: 5, capitals: 1, digits: 0, casePattern: 'Title', shape: 'Xx+',
    leadingSpaces: 0, trailingSpaces: 0, innerSpaces: 0, nbsp: 0, zeroWidth: 0,
    scripts: ['Latin'], mixedScript: false, normalization: 'NFC',
    maxCodePoint: 453, codePointClass: 'above-latin1', commas: 0, dots: 0,
  });
});

test('FE14', () => {
  assertColumns(fingerprint('  Tanvi@Example.com ', 'email'), {
    v: 1, kind: 'email', codePoints: 20, graphemes: 20, utf16: 20, utf8Bytes: 20,
    letters: 15, capitals: 2, digits: 0, casePattern: 'Title', shape: '_+Xx+@Xx+.x+_',
    leadingSpaces: 2, trailingSpaces: 1, innerSpaces: 0, nbsp: 0, zeroWidth: 0,
    scripts: ['Latin'], mixedScript: false, normalization: 'ascii',
    maxCodePoint: 120, codePointClass: 'ascii', commas: 0, dots: 1,
  });
});

test('FE15', () => {
  assertColumns(fingerprint('tanvi@example.com\t', 'email'), {
    v: 1, kind: 'email', codePoints: 18, graphemes: 18, utf16: 18, utf8Bytes: 18,
    letters: 15, capitals: 0, digits: 0, casePattern: 'lower', shape: 'x+@x+.x+_',
    leadingSpaces: 0, trailingSpaces: 1, innerSpaces: 0, nbsp: 0, zeroWidth: 0,
    scripts: ['Latin'], mixedScript: false, normalization: 'ascii',
    maxCodePoint: 120, codePointClass: 'ascii', commas: 0, dots: 1,
  });
});

test('FE16', () => {
  assertColumns(fingerprint('\u00A0tanvi@example.com', 'email'), {
    v: 1, kind: 'email', codePoints: 18, graphemes: 18, utf16: 18, utf8Bytes: 19,
    letters: 15, capitals: 0, digits: 0, casePattern: 'lower', shape: '_x+@x+.x+',
    leadingSpaces: 1, trailingSpaces: 0, innerSpaces: 0, nbsp: 1, zeroWidth: 0,
    scripts: ['Latin'], mixedScript: false, normalization: 'NFC',
    maxCodePoint: 160, codePointClass: 'latin1', commas: 0, dots: 1,
  });
});

test('FE17', () => {
  assertColumns(fingerprint('\uFEFFtanvi@example.com', 'email'), {
    v: 1, kind: 'email', codePoints: 18, graphemes: 18, utf16: 18, utf8Bytes: 20,
    letters: 15, capitals: 0, digits: 0, casePattern: 'lower', shape: 'zx+@x+.x+',
    leadingSpaces: 0, trailingSpaces: 0, innerSpaces: 0, nbsp: 0, zeroWidth: 1,
    scripts: ['Latin'], mixedScript: false, normalization: 'NFC',
    maxCodePoint: 65279, codePointClass: 'above-latin1', commas: 0, dots: 1,
  });
});

test('FE18', () => {
  assertColumns(fingerprint(' ', 'text'), {
    v: 1, kind: 'text', codePoints: 1, graphemes: 1, utf16: 1, utf8Bytes: 1,
    letters: 0, capitals: 0, digits: 0, casePattern: 'none', shape: '_',
    leadingSpaces: 1, trailingSpaces: 0, innerSpaces: 0, nbsp: 0, zeroWidth: 0,
    scripts: [], mixedScript: false, normalization: 'ascii',
    maxCodePoint: 32, codePointClass: 'ascii', commas: 0, dots: 0,
  });
});

test('FE19', () => {
  assertColumns(fingerprint('Kiran  Rao', 'text'), {
    v: 1, kind: 'text', codePoints: 10, graphemes: 10, utf16: 10, utf8Bytes: 10,
    letters: 8, capitals: 2, digits: 0, casePattern: 'Title', shape: 'Xx+_+Xx+',
    leadingSpaces: 0, trailingSpaces: 0, innerSpaces: 2, nbsp: 0, zeroWidth: 0,
    scripts: ['Latin'], mixedScript: false, normalization: 'ascii',
    maxCodePoint: 114, codePointClass: 'ascii', commas: 0, dots: 0,
  });
});

test('FE20', () => {
  assertColumns(fingerprint('Ame\u0301lie', 'text'), {
    v: 1, kind: 'text', codePoints: 7, graphemes: 6, utf16: 7, utf8Bytes: 8,
    letters: 6, capitals: 1, digits: 0, casePattern: 'Title', shape: 'Xx+mx+',
    leadingSpaces: 0, trailingSpaces: 0, innerSpaces: 0, nbsp: 0, zeroWidth: 0,
    scripts: ['Latin'], mixedScript: false, normalization: 'NFD',
    maxCodePoint: 769, codePointClass: 'above-latin1', commas: 0, dots: 0,
  });
});

test('FE21', () => {
  assertColumns(fingerprint('Jose\u0301 Ram\u00EDrez', 'text'), {
    v: 1, kind: 'text', codePoints: 13, graphemes: 12, utf16: 13, utf8Bytes: 15,
    letters: 11, capitals: 2, digits: 0, casePattern: 'Title', shape: 'Xx+m_Xx+',
    leadingSpaces: 0, trailingSpaces: 0, innerSpaces: 1, nbsp: 0, zeroWidth: 0,
    scripts: ['Latin'], mixedScript: false, normalization: 'neither',
    maxCodePoint: 769, codePointClass: 'above-latin1', commas: 0, dots: 0,
  });
});

test('FE22', () => {
  assertColumns(fingerprint('Jose\u0301@example.com', 'email'), {
    v: 1, kind: 'email', codePoints: 17, graphemes: 16, utf16: 17, utf8Bytes: 18,
    letters: 14, capitals: 1, digits: 0, casePattern: 'Title', shape: 'Xx+m@x+.x+',
    leadingSpaces: 0, trailingSpaces: 0, innerSpaces: 0, nbsp: 0, zeroWidth: 0,
    scripts: ['Latin'], mixedScript: false, normalization: 'NFD',
    maxCodePoint: 769, codePointClass: 'above-latin1', commas: 0, dots: 1,
  });
});

test('FE23', () => {
  assertColumns(fingerprint('राहुल', 'text'), {
    v: 1, kind: 'text', codePoints: 5, graphemes: 3, utf16: 5, utf8Bytes: 15,
    letters: 3, capitals: 0, digits: 0, casePattern: 'none', shape: 'amama',
    leadingSpaces: 0, trailingSpaces: 0, innerSpaces: 0, nbsp: 0, zeroWidth: 0,
    scripts: ['Devanagari'], mixedScript: false, normalization: 'NFC',
    maxCodePoint: 2369, codePointClass: 'above-latin1', commas: 0, dots: 0,
  });
});

test('FE24', () => {
  assertColumns(fingerprint('Tanvi राहुल', 'text'), {
    v: 1, kind: 'text', codePoints: 11, graphemes: 9, utf16: 11, utf8Bytes: 21,
    letters: 8, capitals: 1, digits: 0, casePattern: 'Title', shape: 'Xx+_amama',
    leadingSpaces: 0, trailingSpaces: 0, innerSpaces: 1, nbsp: 0, zeroWidth: 0,
    scripts: ['Latin', 'Devanagari'], mixedScript: true, normalization: 'NFC',
    maxCodePoint: 2369, codePointClass: 'above-latin1', commas: 0, dots: 0,
  });
});

test('FE25', () => {
  assertColumns(fingerprint('सुनीता देवी', 'text'), {
    v: 1, kind: 'text', codePoints: 11, graphemes: 6, utf16: 11, utf8Bytes: 31,
    letters: 5, capitals: 0, digits: 0, casePattern: 'none', shape: 'amamam_amam',
    leadingSpaces: 0, trailingSpaces: 0, innerSpaces: 1, nbsp: 0, zeroWidth: 0,
    scripts: ['Devanagari'], mixedScript: false, normalization: 'NFC',
    maxCodePoint: 2375, codePointClass: 'above-latin1', commas: 0, dots: 0,
  });
});

test('FE26', () => {
  assertColumns(fingerprint('தமிழ்', 'text'), {
    v: 1, kind: 'text', codePoints: 5, graphemes: 3, utf16: 5, utf8Bytes: 15,
    letters: 3, capitals: 0, digits: 0, casePattern: 'none', shape: 'a+mam',
    leadingSpaces: 0, trailingSpaces: 0, innerSpaces: 0, nbsp: 0, zeroWidth: 0,
    scripts: ['Tamil'], mixedScript: false, normalization: 'NFC',
    maxCodePoint: 3021, codePointClass: 'above-latin1', commas: 0, dots: 0,
  });
});

test('FE27', () => {
  assertColumns(fingerprint('கவிதா', 'text'), {
    v: 1, kind: 'text', codePoints: 5, graphemes: 3, utf16: 5, utf8Bytes: 15,
    letters: 3, capitals: 0, digits: 0, casePattern: 'none', shape: 'a+mam',
    leadingSpaces: 0, trailingSpaces: 0, innerSpaces: 0, nbsp: 0, zeroWidth: 0,
    scripts: ['Tamil'], mixedScript: false, normalization: 'NFC',
    maxCodePoint: 3007, codePointClass: 'above-latin1', commas: 0, dots: 0,
  });
});

test('FE28', () => {
  assertColumns(fingerprint('M\u00FCller', 'text'), {
    v: 1, kind: 'text', codePoints: 6, graphemes: 6, utf16: 6, utf8Bytes: 7,
    letters: 6, capitals: 1, digits: 0, casePattern: 'Title', shape: 'Xx+',
    leadingSpaces: 0, trailingSpaces: 0, innerSpaces: 0, nbsp: 0, zeroWidth: 0,
    scripts: ['Latin'], mixedScript: false, normalization: 'NFC',
    maxCodePoint: 252, codePointClass: 'latin1', commas: 0, dots: 0,
  });
});

test('FE29', () => {
  assertColumns(fingerprint('Jos\u00E9 Ma\u00F1as', 'text'), {
    v: 1, kind: 'text', codePoints: 10, graphemes: 10, utf16: 10, utf8Bytes: 12,
    letters: 9, capitals: 2, digits: 0, casePattern: 'Title', shape: 'Xx+_Xx+',
    leadingSpaces: 0, trailingSpaces: 0, innerSpaces: 1, nbsp: 0, zeroWidth: 0,
    scripts: ['Latin'], mixedScript: false, normalization: 'NFC',
    maxCodePoint: 241, codePointClass: 'latin1', commas: 0, dots: 0,
  });
});

test('FE30', () => {
  assertColumns(fingerprint('Dvo\u0159\u00E1k', 'text'), {
    v: 1, kind: 'text', codePoints: 6, graphemes: 6, utf16: 6, utf8Bytes: 8,
    letters: 6, capitals: 1, digits: 0, casePattern: 'Title', shape: 'Xx+',
    leadingSpaces: 0, trailingSpaces: 0, innerSpaces: 0, nbsp: 0, zeroWidth: 0,
    scripts: ['Latin'], mixedScript: false, normalization: 'NFC',
    maxCodePoint: 345, codePointClass: 'above-latin1', commas: 0, dots: 0,
  });
});

test('FE31', () => {
  assertColumns(fingerprint('\u015Eahin', 'text'), {
    v: 1, kind: 'text', codePoints: 5, graphemes: 5, utf16: 5, utf8Bytes: 6,
    letters: 5, capitals: 1, digits: 0, casePattern: 'Title', shape: 'Xx+',
    leadingSpaces: 0, trailingSpaces: 0, innerSpaces: 0, nbsp: 0, zeroWidth: 0,
    scripts: ['Latin'], mixedScript: false, normalization: 'NFC',
    maxCodePoint: 350, codePointClass: 'above-latin1', commas: 0, dots: 0,
  });
});

test('FE32', () => {
  assertColumns(fingerprint('\u{1F642}', 'text'), {
    v: 1, kind: 'text', codePoints: 1, graphemes: 1, utf16: 2, utf8Bytes: 4,
    letters: 0, capitals: 0, digits: 0, casePattern: 'none', shape: '🙂',
    leadingSpaces: 0, trailingSpaces: 0, innerSpaces: 0, nbsp: 0, zeroWidth: 0,
    scripts: [], mixedScript: false, normalization: 'NFC',
    maxCodePoint: 128578, codePointClass: 'above-latin1', commas: 0, dots: 0,
  });
});

test('FE33', () => {
  assertColumns(fingerprint('\u{1F468}\u200D\u{1F469}\u200D\u{1F467}', 'text'), {
    v: 1, kind: 'text', codePoints: 5, graphemes: 1, utf16: 8, utf8Bytes: 18,
    letters: 0, capitals: 0, digits: 0, casePattern: 'none', shape: '👨z👩z👧',
    leadingSpaces: 0, trailingSpaces: 0, innerSpaces: 0, nbsp: 0, zeroWidth: 2,
    scripts: [], mixedScript: false, normalization: 'NFC',
    maxCodePoint: 128105, codePointClass: 'above-latin1', commas: 0, dots: 0,
  });
});

test('FE34', () => {
  assertColumns(fingerprint('\u20B9 1,00,000', 'number-like'), {
    v: 1, kind: 'number-like', codePoints: 10, graphemes: 10, utf16: 10, utf8Bytes: 12,
    letters: 0, capitals: 0, digits: 6, casePattern: 'none', shape: '₹_9,9+,9+',
    leadingSpaces: 0, trailingSpaces: 0, innerSpaces: 1, nbsp: 0, zeroWidth: 0,
    scripts: [], mixedScript: false, normalization: 'NFC',
    maxCodePoint: 8377, codePointClass: 'above-latin1', commas: 2, dots: 0,
    grouping: 'indian', numberResult: 'NaN', parseFloatResult: 'NaN',
  });
});

test('FE35', () => {
  assertColumns(fingerprint('\u20B9100', 'number-like'), {
    v: 1, kind: 'number-like', codePoints: 4, graphemes: 4, utf16: 4, utf8Bytes: 6,
    letters: 0, capitals: 0, digits: 3, casePattern: 'none', shape: '₹9+',
    leadingSpaces: 0, trailingSpaces: 0, innerSpaces: 0, nbsp: 0, zeroWidth: 0,
    scripts: [], mixedScript: false, normalization: 'NFC',
    maxCodePoint: 8377, codePointClass: 'above-latin1', commas: 0, dots: 0,
    grouping: 'none', numberResult: 'NaN', parseFloatResult: 'NaN',
  });
});

test('FE36', () => {
  assertColumns(fingerprint('10,00,000', 'number-like'), {
    v: 1, kind: 'number-like', codePoints: 9, graphemes: 9, utf16: 9, utf8Bytes: 9,
    letters: 0, capitals: 0, digits: 7, casePattern: 'none', shape: '9+,9+,9+',
    leadingSpaces: 0, trailingSpaces: 0, innerSpaces: 0, nbsp: 0, zeroWidth: 0,
    scripts: [], mixedScript: false, normalization: 'ascii',
    maxCodePoint: 49, codePointClass: 'ascii', commas: 2, dots: 0,
    grouping: 'indian', numberResult: 'NaN', parseFloatResult: '10',
  });
});

test('FE37', () => {
  assertColumns(fingerprint('7,21,794', 'number-like'), {
    v: 1, kind: 'number-like', codePoints: 8, graphemes: 8, utf16: 8, utf8Bytes: 8,
    letters: 0, capitals: 0, digits: 6, casePattern: 'none', shape: '9,9+,9+',
    leadingSpaces: 0, trailingSpaces: 0, innerSpaces: 0, nbsp: 0, zeroWidth: 0,
    scripts: [], mixedScript: false, normalization: 'ascii',
    maxCodePoint: 57, codePointClass: 'ascii', commas: 2, dots: 0,
    grouping: 'indian', numberResult: 'NaN', parseFloatResult: '7',
  });
});

test('FE38', () => {
  assertColumns(fingerprint('1,00,00,000', 'number-like'), {
    v: 1, kind: 'number-like', codePoints: 11, graphemes: 11, utf16: 11, utf8Bytes: 11,
    letters: 0, capitals: 0, digits: 8, casePattern: 'none', shape: '9,9+,9+,9+',
    leadingSpaces: 0, trailingSpaces: 0, innerSpaces: 0, nbsp: 0, zeroWidth: 0,
    scripts: [], mixedScript: false, normalization: 'ascii',
    maxCodePoint: 49, codePointClass: 'ascii', commas: 3, dots: 0,
    grouping: 'indian', numberResult: 'NaN', parseFloatResult: '1',
  });
});

test('FE39', () => {
  assertColumns(fingerprint('1,000', 'number-like'), {
    v: 1, kind: 'number-like', codePoints: 5, graphemes: 5, utf16: 5, utf8Bytes: 5,
    letters: 0, capitals: 0, digits: 4, casePattern: 'none', shape: '9,9+',
    leadingSpaces: 0, trailingSpaces: 0, innerSpaces: 0, nbsp: 0, zeroWidth: 0,
    scripts: [], mixedScript: false, normalization: 'ascii',
    maxCodePoint: 49, codePointClass: 'ascii', commas: 1, dots: 0,
    grouping: 'western', numberResult: 'NaN', parseFloatResult: '1',
  });
});

test('FE40', () => {
  assertColumns(fingerprint('1,00,000.50', 'number-like'), {
    v: 1, kind: 'number-like', codePoints: 11, graphemes: 11, utf16: 11, utf8Bytes: 11,
    letters: 0, capitals: 0, digits: 8, casePattern: 'none', shape: '9,9+,9+.9+',
    leadingSpaces: 0, trailingSpaces: 0, innerSpaces: 0, nbsp: 0, zeroWidth: 0,
    scripts: [], mixedScript: false, normalization: 'ascii',
    maxCodePoint: 53, codePointClass: 'ascii', commas: 2, dots: 1,
    grouping: 'indian', numberResult: 'NaN', parseFloatResult: '1',
  });
});

test('FE41', () => {
  assertColumns(fingerprint(' 1,00,000 ', 'number-like'), {
    v: 1, kind: 'number-like', codePoints: 10, graphemes: 10, utf16: 10, utf8Bytes: 10,
    letters: 0, capitals: 0, digits: 6, casePattern: 'none', shape: '_9,9+,9+_',
    leadingSpaces: 1, trailingSpaces: 1, innerSpaces: 0, nbsp: 0, zeroWidth: 0,
    scripts: [], mixedScript: false, normalization: 'ascii',
    maxCodePoint: 49, codePointClass: 'ascii', commas: 2, dots: 0,
    grouping: 'indian', numberResult: 'NaN', parseFloatResult: '1',
  });
});

test('FE42', () => {
  assertColumns(fingerprint('1,0,000', 'number-like'), {
    v: 1, kind: 'number-like', codePoints: 7, graphemes: 7, utf16: 7, utf8Bytes: 7,
    letters: 0, capitals: 0, digits: 5, casePattern: 'none', shape: '9,9,9+',
    leadingSpaces: 0, trailingSpaces: 0, innerSpaces: 0, nbsp: 0, zeroWidth: 0,
    scripts: [], mixedScript: false, normalization: 'ascii',
    maxCodePoint: 49, codePointClass: 'ascii', commas: 2, dots: 0,
    grouping: 'irregular', numberResult: 'NaN', parseFloatResult: '1',
  });
});

test('FE43', () => {
  assertColumns(fingerprint('\u0967,\u0966\u0966,\u0966\u0966\u0966', 'number-like'), {
    v: 1, kind: 'number-like', codePoints: 8, graphemes: 8, utf16: 8, utf8Bytes: 20,
    letters: 0, capitals: 0, digits: 6, casePattern: 'none', shape: '9,9+,9+',
    leadingSpaces: 0, trailingSpaces: 0, innerSpaces: 0, nbsp: 0, zeroWidth: 0,
    scripts: [], mixedScript: false, normalization: 'NFC',
    maxCodePoint: 2407, codePointClass: 'above-latin1', commas: 2, dots: 0,
    grouping: 'irregular', numberResult: 'NaN', parseFloatResult: 'NaN',
  });
});

test('FE44', () => {
  assertColumns(fingerprint('12 34 567', 'number-like'), {
    v: 1, kind: 'number-like', codePoints: 9, graphemes: 9, utf16: 9, utf8Bytes: 9,
    letters: 0, capitals: 0, digits: 7, casePattern: 'none', shape: '9+_9+_9+',
    leadingSpaces: 0, trailingSpaces: 0, innerSpaces: 2, nbsp: 0, zeroWidth: 0,
    scripts: [], mixedScript: false, normalization: 'ascii',
    maxCodePoint: 55, codePointClass: 'ascii', commas: 0, dots: 0,
    grouping: 'spaces', numberResult: 'NaN', parseFloatResult: '12',
  });
});

test('FE45', () => {
  assertColumns(fingerprint('100000.00', 'number-like'), {
    v: 1, kind: 'number-like', codePoints: 9, graphemes: 9, utf16: 9, utf8Bytes: 9,
    letters: 0, capitals: 0, digits: 8, casePattern: 'none', shape: '9+.9+',
    leadingSpaces: 0, trailingSpaces: 0, innerSpaces: 0, nbsp: 0, zeroWidth: 0,
    scripts: [], mixedScript: false, normalization: 'ascii',
    maxCodePoint: 49, codePointClass: 'ascii', commas: 0, dots: 1,
    grouping: 'none', numberResult: '100000', parseFloatResult: '100000',
  });
});

test('FE46', () => {
  assertColumns(fingerprint('1,00,000', 'text'), {
    v: 1, kind: 'text', codePoints: 8, graphemes: 8, utf16: 8, utf8Bytes: 8,
    letters: 0, capitals: 0, digits: 6, casePattern: 'none', shape: '9,9+,9+',
    leadingSpaces: 0, trailingSpaces: 0, innerSpaces: 0, nbsp: 0, zeroWidth: 0,
    scripts: [], mixedScript: false, normalization: 'ascii',
    maxCodePoint: 49, codePointClass: 'ascii', commas: 2, dots: 0,
  });
});

test('ME1', () => {
  assert.equal(
    fingerprintsMatch(fingerprint('Test.User@Example.com', 'email'), fingerprint('Ashok.Bhadra@Example.com', 'email')),
    false,
  );
});

test('ME2', () => {
  assert.equal(
    fingerprintsMatch(fingerprint('1,00,000', 'number-like'), fingerprint('7,21,794', 'number-like')),
    false,
  );
});

test('ME3', () => {
  assert.equal(
    fingerprintsMatch(fingerprint('1,00,000', 'number-like'), fingerprint('2,00,000', 'number-like')),
    false,
  );
});

test('ME4', () => {
  assert.equal(
    fingerprintsMatch(fingerprint('Tanvi.Rathod@Outlook.com', 'email'), fingerprint(' Tanvi.Rathod@Outlook.com', 'email')),
    false,
  );
});

test('ME5', () => {
  assert.equal(
    fingerprintsMatch(fingerprint('राहुल शर्मा', 'text'), fingerprint('सुनीता देवी', 'text')),
    false,
  );
});

test('ME6', () => {
  assert.equal(
    fingerprintsMatch(fingerprint('Jos\u00E9 Ma\u00F1as', 'text'), fingerprint('Ren\u00E9 Pe\u00F1as', 'text')),
    true,
  );
});

test('ME7', () => {
  assert.equal(
    fingerprintsMatch(fingerprint('Kiran Rao', 'text'), fingerprint('Asha Menon', 'text')),
    false,
  );
});

test('ME8', () => {
  assert.equal(
    fingerprintsMatch(fingerprint('Kiran Rao', 'text'), fingerprint('Arjun Das', 'text')),
    true,
  );
});

test('ME9', () => {
  assert.equal(
    fingerprintsMatch(fingerprint('test.user@example.com', 'email'), fingerprint('kiran.rao2@example.com', 'email')),
    false,
  );
});

test('ME10', () => {
  assert.equal(
    fingerprintsMatch(fingerprint('Test.User@Example.com', 'email'), fingerprint('Kiran.Rao@Example.com', 'email')),
    true,
  );
});

test('ME11', () => {
  assert.equal(
    fingerprintsMatch(fingerprint('Test.User@Example.com', 'email'), fingerprint('Test.User@Example.com', 'text')),
    false,
  );
});

test('ME12', () => {
  assert.equal(
    fingerprintsMatch(fingerprint('Ame\u0301lie', 'text'), fingerprint('Am\u00E9lie', 'text')),
    false,
  );
});
