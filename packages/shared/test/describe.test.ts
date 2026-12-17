import { test } from 'node:test';
import assert from 'node:assert/strict';
import { describe, describeShort, stepText } from '../src/describe.ts';
import { fingerprint } from '../src/fingerprint.ts';
import type { Step } from '../src/types.ts';

// D1–D24 and ST1–ST10: CONTRACTS 4.1 (describe.ts). DE1–DE46: PLAN-B card B-T01b, each with the value
// and kind of the FE row with the same number (PLAN-B card B-T01a). Strings are copied exactly;
// the separator is ' · ' (U+00B7) and the arrow is '→' (U+2192).

// ---------- D1–D24: CONTRACTS 4.1 ----------

test('D1', () => {
  const fp = fingerprint('Tanvi.Rathod@Outlook.com', 'email');
  assert.equal(describe(fp), 'email · 24 chars · 3 capitals (at word starts) · no edge spaces · Latin script · shape Xx+.Xx+@Xx+.x+');
  assert.equal(describeShort(fp), 'email: 24 chars · 3 capitals');
});

test('D2', () => {
  const fp = fingerprint('tanvi_rathod+news@example.org', 'email');
  assert.equal(describe(fp), 'email · 29 chars · no capitals · no edge spaces · Latin script · shape x+\\_x+\\+x+@x+.x+');
  assert.equal(describeShort(fp), 'email: 29 chars · no capitals');
});

test('D3', () => {
  const fp = fingerprint('TEST.USER@EXAMPLE.COM', 'email');
  assert.equal(describe(fp), 'email · 21 chars · 18 capitals (all letters) · no edge spaces · Latin script · shape X+.X+@X+.X+');
  assert.equal(describeShort(fp), 'email: 21 chars · 18 capitals');
});

test('D4', () => {
  const fp = fingerprint('teSt.user@example.com', 'email');
  assert.equal(describe(fp), 'email · 21 chars · 1 capital (inside a word) · no edge spaces · Latin script · shape x+Xx.x+@x+.x+');
  assert.equal(describeShort(fp), 'email: 21 chars · 1 capital');
});

test('D5', () => {
  const fp = fingerprint(' test.user@example.com ', 'email');
  assert.equal(describe(fp), 'email · 23 chars · no capitals · edge spaces: 1 at start, 1 at end · Latin script · shape _x+.x+@x+.x+_');
  assert.equal(describeShort(fp), 'email: 23 chars · no capitals');
});

test('D6', () => {
  const fp = fingerprint('test\u00A0user@example.com', 'email');
  assert.equal(describe(fp), 'email · 21 chars · no capitals · no edge spaces · 1 inner space · 1 non-breaking space · Latin script · max code point U+00A0 (Latin-1) · shape x+_x+@x+.x+');
  assert.equal(describeShort(fp), 'email: 21 chars · no capitals');
});

test('D7', () => {
  const fp = fingerprint('test\u200Buser@example.com', 'email');
  assert.equal(describe(fp), 'email · 21 chars · no capitals · no edge spaces · 1 zero-width character · Latin script · max code point U+200B (above Latin-1) · shape x+zx+@x+.x+');
  assert.equal(describeShort(fp), 'email: 21 chars · no capitals');
});

test('D8', () => {
  const fp = fingerprint('p\u0430ypal@example.com', 'email');
  assert.equal(describe(fp), 'email · 18 chars · no capitals · no edge spaces · mixed scripts: Latin + Cyrillic · max code point U+0430 (above Latin-1) · shape x+@x+.x+');
  assert.equal(describeShort(fp), 'email: 18 chars · no capitals');
});

test('D9', () => {
  const fp = fingerprint('', 'email');
  assert.equal(describe(fp), 'email · empty');
  assert.equal(describeShort(fp), 'email: empty');
});

test('D10', () => {
  const fp = fingerprint('1,00,000', 'number-like');
  assert.equal(describe(fp), 'number-like · 8 chars · 2 commas · Indian (lakh) grouping · Number()=NaN · parseFloat()=1');
  assert.equal(describeShort(fp), 'number-like: 8 chars · 2 commas');
});

test('D11', () => {
  const fp = fingerprint('721,794', 'number-like');
  assert.equal(describe(fp), 'number-like · 7 chars · 1 comma · Western grouping · Number()=NaN · parseFloat()=721');
  assert.equal(describeShort(fp), 'number-like: 7 chars · 1 comma');
});

test('D12', () => {
  const fp = fingerprint('100000', 'number-like');
  assert.equal(describe(fp), 'number-like · 6 chars · no commas · no grouping · Number()=100000 · parseFloat()=100000');
  assert.equal(describeShort(fp), 'number-like: 6 chars · no commas');
});

test('D13', () => {
  const fp = fingerprint('1 00 000', 'number-like');
  assert.equal(describe(fp), 'number-like · 8 chars · no commas · spaces as separators · Number()=NaN · parseFloat()=1');
  assert.equal(describeShort(fp), 'number-like: 8 chars · no commas');
});

test('D14', () => {
  const fp = fingerprint('\u20B91,00,000', 'number-like');
  assert.equal(describe(fp), 'number-like · 9 chars · 2 commas · Indian (lakh) grouping · max code point U+20B9 (above Latin-1) · Number()=NaN · parseFloat()=NaN');
  assert.equal(describeShort(fp), 'number-like: 9 chars · 2 commas');
});

test('D15', () => {
  const fp = fingerprint('12,34', 'number-like');
  assert.equal(describe(fp), 'number-like · 5 chars · 1 comma · irregular commas · Number()=NaN · parseFloat()=12');
  assert.equal(describeShort(fp), 'number-like: 5 chars · 1 comma');
});

test('D16', () => {
  const fp = fingerprint('राहुल शर्मा', 'text');
  assert.equal(describe(fp), 'text · 6 chars · 11 code points · Devanagari · max code point U+094D (above Latin-1)');
  assert.equal(describeShort(fp), 'text: 6 chars · Devanagari');
});

test('D17', () => {
  const fp = fingerprint('Jose\u0301', 'text');
  assert.equal(describe(fp), 'text · 4 chars · 5 code points · 1 capital (at word start) · decomposed accents (NFD) · Latin · max code point U+0301 (above Latin-1)');
  assert.equal(describeShort(fp), 'text: 4 chars · 1 capital');
});

test('D18', () => {
  const fp = fingerprint('Jos\u00E9', 'text');
  assert.equal(describe(fp), 'text · 4 chars · 1 capital (at word start) · Latin · max code point U+00E9 (Latin-1)');
  assert.equal(describeShort(fp), 'text: 4 chars · 1 capital');
});

test('D19', () => {
  const fp = fingerprint('\u0141ukasz', 'text');
  assert.equal(describe(fp), 'text · 6 chars · 1 capital (at word start) · Latin · max code point U+0141 (above Latin-1)');
  assert.equal(describeShort(fp), 'text: 6 chars · 1 capital');
});

test('D20', () => {
  const fp = fingerprint('Hi \u{1F44B}\u{1F3FD}', 'text');
  assert.equal(describe(fp), 'text · 4 chars · 5 code points · 1 capital (at word start) · Latin · max code point U+1F44B (above Latin-1)');
  assert.equal(describeShort(fp), 'text: 4 chars · 1 capital');
});

test('D21', () => {
  const fp = fingerprint('  ', 'text');
  assert.equal(describe(fp), 'text · 2 chars · edge spaces: 2 at start, 0 at end · no letters · max code point U+0020 (ASCII)');
  assert.equal(describeShort(fp), 'text: 2 chars · no letters');
});

test('D22', () => {
  const fp = fingerprint('+91 98765 43210', 'text');
  assert.equal(describe(fp), 'text · 15 chars · no letters · max code point U+0039 (ASCII)');
  assert.equal(describeShort(fp), 'text: 15 chars · no letters');
});

test('D23', () => {
  const fp = fingerprint('', 'number-like');
  assert.equal(describe(fp), 'number-like · empty');
  assert.equal(describeShort(fp), 'number-like: empty');
});

test('D24', () => {
  const fp = fingerprint('', 'text');
  assert.equal(describe(fp), 'text · empty');
  assert.equal(describeShort(fp), 'text: empty');
});

// ---------- DE1–DE46: PLAN-B B-T01b (values and kinds from FE1–FE46) ----------

test('DE1', () => {
  const fp = fingerprint('Tanvi.rathod@outlook.com', 'email');
  assert.equal(describe(fp), 'email · 24 chars · 1 capital (at word start) · no edge spaces · Latin script · shape Xx+.x+@x+.x+');
  assert.equal(describeShort(fp), 'email: 24 chars · 1 capital');
});

test('DE2', () => {
  const fp = fingerprint('tanvi.Rathod@outlook.com', 'email');
  assert.equal(describe(fp), 'email · 24 chars · 1 capital (at word start) · no edge spaces · Latin script · shape x+.Xx+@x+.x+');
  assert.equal(describeShort(fp), 'email: 24 chars · 1 capital');
});

test('DE3', () => {
  const fp = fingerprint('tanvi.rathod@Outlook.com', 'email');
  assert.equal(describe(fp), 'email · 24 chars · 1 capital (at word start) · no edge spaces · Latin script · shape x+.x+@Xx+.x+');
  assert.equal(describeShort(fp), 'email: 24 chars · 1 capital');
});

test('DE4', () => {
  const fp = fingerprint('Tanvi.Rathod@Outlook.Com', 'email');
  assert.equal(describe(fp), 'email · 24 chars · 4 capitals (at word starts) · no edge spaces · Latin script · shape Xx+.Xx+@Xx+.Xx+');
  assert.equal(describeShort(fp), 'email: 24 chars · 4 capitals');
});

test('DE5', () => {
  const fp = fingerprint('TaNvi.rathod@outlook.com', 'email');
  assert.equal(describe(fp), 'email · 24 chars · 2 capitals (some inside words) · no edge spaces · Latin script · shape XxXx+.x+@x+.x+');
  assert.equal(describeShort(fp), 'email: 24 chars · 2 capitals');
});

test('DE6', () => {
  const fp = fingerprint('A@example.com', 'email');
  assert.equal(describe(fp), 'email · 13 chars · 1 capital (at word start) · no edge spaces · Latin script · shape X@x+.x+');
  assert.equal(describeShort(fp), 'email: 13 chars · 1 capital');
});

test('DE7', () => {
  const fp = fingerprint('AB@example.com', 'email');
  assert.equal(describe(fp), 'email · 14 chars · 2 capitals (some inside words) · no edge spaces · Latin script · shape X+@x+.x+');
  assert.equal(describeShort(fp), 'email: 14 chars · 2 capitals');
});

test('DE8', () => {
  const fp = fingerprint('Test.User@Example.com', 'email');
  assert.equal(describe(fp), 'email · 21 chars · 3 capitals (at word starts) · no edge spaces · Latin script · shape Xx+.Xx+@Xx+.x+');
  assert.equal(describeShort(fp), 'email: 21 chars · 3 capitals');
});

test('DE9', () => {
  const fp = fingerprint("O'Brien", 'text');
  assert.equal(describe(fp), 'text · 7 chars · 2 capitals (at word starts) · Latin · max code point U+0072 (ASCII)');
  assert.equal(describeShort(fp), 'text: 7 chars · 2 capitals');
});

test('DE10', () => {
  const fp = fingerprint('McDonald', 'text');
  assert.equal(describe(fp), 'text · 8 chars · 2 capitals (some inside words) · Latin · max code point U+006F (ASCII)');
  assert.equal(describeShort(fp), 'text: 8 chars · 2 capitals');
});

test('DE11', () => {
  const fp = fingerprint('r2D2', 'text');
  assert.equal(describe(fp), 'text · 4 chars · 1 capital (at word start) · Latin · max code point U+0072 (ASCII)');
  assert.equal(describeShort(fp), 'text: 4 chars · 1 capital');
});

test('DE12', () => {
  const fp = fingerprint('Jose\u0301Luis', 'text');
  assert.equal(describe(fp), 'text · 8 chars · 9 code points · 2 capitals (some inside words) · decomposed accents (NFD) · Latin · max code point U+0301 (above Latin-1)');
  assert.equal(describeShort(fp), 'text: 8 chars · 2 capitals');
});

test('DE13', () => {
  const fp = fingerprint('\u01C5emal', 'text');
  assert.equal(describe(fp), 'text · 5 chars · 1 capital (at word start) · Latin · max code point U+01C5 (above Latin-1)');
  assert.equal(describeShort(fp), 'text: 5 chars · 1 capital');
});

test('DE14', () => {
  const fp = fingerprint('  Tanvi@Example.com ', 'email');
  assert.equal(describe(fp), 'email · 20 chars · 2 capitals (at word starts) · edge spaces: 2 at start, 1 at end · Latin script · shape _+Xx+@Xx+.x+_');
  assert.equal(describeShort(fp), 'email: 20 chars · 2 capitals');
});

test('DE15', () => {
  const fp = fingerprint('tanvi@example.com\t', 'email');
  assert.equal(describe(fp), 'email · 18 chars · no capitals · edge spaces: 0 at start, 1 at end · Latin script · shape x+@x+.x+_');
  assert.equal(describeShort(fp), 'email: 18 chars · no capitals');
});

test('DE16', () => {
  const fp = fingerprint('\u00A0tanvi@example.com', 'email');
  assert.equal(describe(fp), 'email · 18 chars · no capitals · edge spaces: 1 at start, 0 at end · 1 non-breaking space · Latin script · max code point U+00A0 (Latin-1) · shape _x+@x+.x+');
  assert.equal(describeShort(fp), 'email: 18 chars · no capitals');
});

test('DE17', () => {
  const fp = fingerprint('\uFEFFtanvi@example.com', 'email');
  assert.equal(describe(fp), 'email · 18 chars · no capitals · no edge spaces · 1 zero-width character · Latin script · max code point U+FEFF (above Latin-1) · shape zx+@x+.x+');
  assert.equal(describeShort(fp), 'email: 18 chars · no capitals');
});

test('DE18', () => {
  const fp = fingerprint(' ', 'text');
  assert.equal(describe(fp), 'text · 1 char · edge spaces: 1 at start, 0 at end · no letters · max code point U+0020 (ASCII)');
  assert.equal(describeShort(fp), 'text: 1 char · no letters');
});

test('DE19', () => {
  const fp = fingerprint('Kiran  Rao', 'text');
  assert.equal(describe(fp), 'text · 10 chars · 2 capitals (at word starts) · Latin · max code point U+0072 (ASCII)');
  assert.equal(describeShort(fp), 'text: 10 chars · 2 capitals');
});

test('DE20', () => {
  const fp = fingerprint('Ame\u0301lie', 'text');
  assert.equal(describe(fp), 'text · 6 chars · 7 code points · 1 capital (at word start) · decomposed accents (NFD) · Latin · max code point U+0301 (above Latin-1)');
  assert.equal(describeShort(fp), 'text: 6 chars · 1 capital');
});

test('DE21', () => {
  const fp = fingerprint('Jose\u0301 Ram\u00EDrez', 'text');
  assert.equal(describe(fp), 'text · 12 chars · 13 code points · 2 capitals (at word starts) · mixed normalization · Latin · max code point U+0301 (above Latin-1)');
  assert.equal(describeShort(fp), 'text: 12 chars · 2 capitals');
});

test('DE22', () => {
  const fp = fingerprint('Jose\u0301@example.com', 'email');
  assert.equal(describe(fp), 'email · 16 chars · 17 code points · 1 capital (at word start) · no edge spaces · decomposed accents (NFD) · Latin script · max code point U+0301 (above Latin-1) · shape Xx+m@x+.x+');
  assert.equal(describeShort(fp), 'email: 16 chars · 1 capital');
});

test('DE23', () => {
  const fp = fingerprint('राहुल', 'text');
  assert.equal(describe(fp), 'text · 3 chars · 5 code points · Devanagari · max code point U+0941 (above Latin-1)');
  assert.equal(describeShort(fp), 'text: 3 chars · Devanagari');
});

test('DE24', () => {
  const fp = fingerprint('Tanvi राहुल', 'text');
  assert.equal(describe(fp), 'text · 9 chars · 11 code points · 1 capital (at word start) · mixed scripts: Latin + Devanagari · max code point U+0941 (above Latin-1)');
  assert.equal(describeShort(fp), 'text: 9 chars · 1 capital');
});

test('DE25', () => {
  const fp = fingerprint('सुनीता देवी', 'text');
  assert.equal(describe(fp), 'text · 6 chars · 11 code points · Devanagari · max code point U+0947 (above Latin-1)');
  assert.equal(describeShort(fp), 'text: 6 chars · Devanagari');
});

test('DE26', () => {
  const fp = fingerprint('தமிழ்', 'text');
  assert.equal(describe(fp), 'text · 3 chars · 5 code points · Tamil · max code point U+0BCD (above Latin-1)');
  assert.equal(describeShort(fp), 'text: 3 chars · Tamil');
});

test('DE27', () => {
  const fp = fingerprint('கவிதா', 'text');
  assert.equal(describe(fp), 'text · 3 chars · 5 code points · Tamil · max code point U+0BBF (above Latin-1)');
  assert.equal(describeShort(fp), 'text: 3 chars · Tamil');
});

test('DE28', () => {
  const fp = fingerprint('M\u00FCller', 'text');
  assert.equal(describe(fp), 'text · 6 chars · 1 capital (at word start) · Latin · max code point U+00FC (Latin-1)');
  assert.equal(describeShort(fp), 'text: 6 chars · 1 capital');
});

test('DE29', () => {
  const fp = fingerprint('Jos\u00E9 Ma\u00F1as', 'text');
  assert.equal(describe(fp), 'text · 10 chars · 2 capitals (at word starts) · Latin · max code point U+00F1 (Latin-1)');
  assert.equal(describeShort(fp), 'text: 10 chars · 2 capitals');
});

test('DE30', () => {
  const fp = fingerprint('Dvo\u0159\u00E1k', 'text');
  assert.equal(describe(fp), 'text · 6 chars · 1 capital (at word start) · Latin · max code point U+0159 (above Latin-1)');
  assert.equal(describeShort(fp), 'text: 6 chars · 1 capital');
});

test('DE31', () => {
  const fp = fingerprint('\u015Eahin', 'text');
  assert.equal(describe(fp), 'text · 5 chars · 1 capital (at word start) · Latin · max code point U+015E (above Latin-1)');
  assert.equal(describeShort(fp), 'text: 5 chars · 1 capital');
});

test('DE32', () => {
  const fp = fingerprint('\u{1F642}', 'text');
  assert.equal(describe(fp), 'text · 1 char · no letters · max code point U+1F642 (above Latin-1)');
  assert.equal(describeShort(fp), 'text: 1 char · no letters');
});

test('DE33', () => {
  const fp = fingerprint('\u{1F468}\u200D\u{1F469}\u200D\u{1F467}', 'text');
  assert.equal(describe(fp), 'text · 1 char · 5 code points · 2 zero-width characters · no letters · max code point U+1F469 (above Latin-1)');
  assert.equal(describeShort(fp), 'text: 1 char · no letters');
});

test('DE34', () => {
  const fp = fingerprint('\u20B9 1,00,000', 'number-like');
  assert.equal(describe(fp), 'number-like · 10 chars · 2 commas · Indian (lakh) grouping · max code point U+20B9 (above Latin-1) · Number()=NaN · parseFloat()=NaN');
  assert.equal(describeShort(fp), 'number-like: 10 chars · 2 commas');
});

test('DE35', () => {
  const fp = fingerprint('\u20B9100', 'number-like');
  assert.equal(describe(fp), 'number-like · 4 chars · no commas · no grouping · max code point U+20B9 (above Latin-1) · Number()=NaN · parseFloat()=NaN');
  assert.equal(describeShort(fp), 'number-like: 4 chars · no commas');
});

test('DE36', () => {
  const fp = fingerprint('10,00,000', 'number-like');
  assert.equal(describe(fp), 'number-like · 9 chars · 2 commas · Indian (lakh) grouping · Number()=NaN · parseFloat()=10');
  assert.equal(describeShort(fp), 'number-like: 9 chars · 2 commas');
});

test('DE37', () => {
  const fp = fingerprint('7,21,794', 'number-like');
  assert.equal(describe(fp), 'number-like · 8 chars · 2 commas · Indian (lakh) grouping · Number()=NaN · parseFloat()=7');
  assert.equal(describeShort(fp), 'number-like: 8 chars · 2 commas');
});

test('DE38', () => {
  const fp = fingerprint('1,00,00,000', 'number-like');
  assert.equal(describe(fp), 'number-like · 11 chars · 3 commas · Indian (lakh) grouping · Number()=NaN · parseFloat()=1');
  assert.equal(describeShort(fp), 'number-like: 11 chars · 3 commas');
});

test('DE39', () => {
  const fp = fingerprint('1,000', 'number-like');
  assert.equal(describe(fp), 'number-like · 5 chars · 1 comma · Western grouping · Number()=NaN · parseFloat()=1');
  assert.equal(describeShort(fp), 'number-like: 5 chars · 1 comma');
});

test('DE40', () => {
  const fp = fingerprint('1,00,000.50', 'number-like');
  assert.equal(describe(fp), 'number-like · 11 chars · 2 commas · Indian (lakh) grouping · 1 dot · Number()=NaN · parseFloat()=1');
  assert.equal(describeShort(fp), 'number-like: 11 chars · 2 commas');
});

test('DE41', () => {
  const fp = fingerprint(' 1,00,000 ', 'number-like');
  assert.equal(describe(fp), 'number-like · 10 chars · 2 commas · Indian (lakh) grouping · edge spaces: 1 at start, 1 at end · Number()=NaN · parseFloat()=1');
  assert.equal(describeShort(fp), 'number-like: 10 chars · 2 commas');
});

test('DE42', () => {
  const fp = fingerprint('1,0,000', 'number-like');
  assert.equal(describe(fp), 'number-like · 7 chars · 2 commas · irregular commas · Number()=NaN · parseFloat()=1');
  assert.equal(describeShort(fp), 'number-like: 7 chars · 2 commas');
});

test('DE43', () => {
  const fp = fingerprint('\u0967,\u0966\u0966,\u0966\u0966\u0966', 'number-like');
  assert.equal(describe(fp), 'number-like · 8 chars · 2 commas · irregular commas · max code point U+0967 (above Latin-1) · Number()=NaN · parseFloat()=NaN');
  assert.equal(describeShort(fp), 'number-like: 8 chars · 2 commas');
});

test('DE44', () => {
  const fp = fingerprint('12 34 567', 'number-like');
  assert.equal(describe(fp), 'number-like · 9 chars · no commas · spaces as separators · Number()=NaN · parseFloat()=12');
  assert.equal(describeShort(fp), 'number-like: 9 chars · no commas');
});

test('DE45', () => {
  const fp = fingerprint('100000.00', 'number-like');
  assert.equal(describe(fp), 'number-like · 9 chars · no commas · no grouping · 1 dot · Number()=100000 · parseFloat()=100000');
  assert.equal(describeShort(fp), 'number-like: 9 chars · no commas');
});

test('DE46', () => {
  const fp = fingerprint('1,00,000', 'text');
  assert.equal(describe(fp), 'text · 8 chars · no letters · max code point U+0031 (ASCII)');
  assert.equal(describeShort(fp), 'text: 8 chars · no letters');
});

// ---------- ST1–ST10: stepText ----------

test('ST1', () => {
  const step: Step = { kind: 'nav', t: 0, route: '/signin' };
  assert.equal(stepText(step), 'Opened /signin');
});

test('ST2', () => {
  const step: Step = {
    kind: 'click',
    t: 0,
    target: { role: 'button', label: 'Sign in', name: null, testId: null },
  };
  assert.equal(stepText(step), 'Clicked "Sign in" (button)');
});

test('ST3', () => {
  const HERO_FP = fingerprint('Tanvi.Rathod@Outlook.com', 'email');
  const step: Step = {
    kind: 'input',
    t: 0,
    target: { role: 'textbox', label: 'Email', name: null, testId: null },
    fp: HERO_FP,
    secret: null,
    pasted: 0,
    edits: 1,
  };
  assert.equal(stepText(step), 'Entered "Email" (email: 24 chars · 3 capitals)');
});

test('ST4', () => {
  const HERO_FP = fingerprint('Tanvi.Rathod@Outlook.com', 'email');
  const step: Step = {
    kind: 'input',
    t: 0,
    target: { role: 'textbox', label: 'Email', name: null, testId: null },
    fp: HERO_FP,
    secret: null,
    pasted: 1,
    edits: 1,
  };
  assert.equal(stepText(step), 'Entered "Email" (email: 24 chars · 3 capitals) · pasted');
});

test('ST5', () => {
  const step: Step = {
    kind: 'input',
    t: 0,
    target: { role: 'textbox', label: 'Password', name: null, testId: null },
    fp: null,
    secret: 'filled',
    pasted: 0,
    edits: 1,
  };
  assert.equal(stepText(step), 'Entered "Password" (secret: filled)');
});

test('ST6', () => {
  const step: Step = {
    kind: 'input',
    t: 0,
    target: { role: 'textbox', label: 'Password', name: null, testId: null },
    fp: null,
    secret: 'empty',
    pasted: 0,
    edits: 1,
  };
  assert.equal(stepText(step), 'Entered "Password" (secret: empty)');
});

test('ST7', () => {
  const step: Step = {
    kind: 'request',
    t: 0,
    method: 'POST',
    route: '/api/app/signin',
    status: 404,
    ms: 187,
    spanId: '00f067aa0ba902b7',
    ref: null,
  };
  assert.equal(stepText(step), 'POST /api/app/signin → 404 in 187 ms');
});

test('ST8', () => {
  const step: Step = {
    kind: 'request',
    t: 0,
    method: 'POST',
    route: '/api/app/signin',
    status: 0,
    ms: 187,
    spanId: '00f067aa0ba902b7',
    ref: null,
  };
  assert.equal(stepText(step), 'POST /api/app/signin → network error in 187 ms');
});

test('ST9', () => {
  const step: Step = { kind: 'flag', t: 0, code: 'NO_SUCH_ID' };
  assert.equal(stepText(step), 'App flagged NO_SUCH_ID');
});

test('ST10', () => {
  const step: Step = { kind: 'report', t: 0 };
  assert.equal(stepText(step), 'Reported a problem');
});
