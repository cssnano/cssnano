import assert from 'node:assert/strict';
import { test } from 'node:test';
import trimCSSWhitespace from '../../src/utils/trimCSSWhitespace.js';

test('trimCSSWhitespace removes every CSS whitespace character from both ends', () => {
  assert.equal(trimCSSWhitespace(' \t\n\r\fa b\f\r\n\t '), 'a b');
});

test('trimCSSWhitespace empties a string of only CSS whitespace', () => {
  assert.equal(trimCSSWhitespace(' \n\t'), '');
});

test('trimCSSWhitespace keeps the Unicode spaces that CSS does not treat as whitespace', () => {
  assert.equal(trimCSSWhitespace('\u00A0a\uFEFF\v'), '\u00A0a\uFEFF\v');
});
