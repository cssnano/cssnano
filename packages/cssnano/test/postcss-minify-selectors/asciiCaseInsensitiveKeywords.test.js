import assert from 'node:assert/strict';
import { test } from 'node:test';
import { normalizeList } from '../../src/plugins/postcss-minify-selectors/lib/selectorScanner.js';

// Keywords match ASCII-case-insensitively (CSS Syntax 3), so U+212A KELVIN SIGN
// must not fold to `k` the way String#toLowerCase does.

test('does not treat a pseudo-class named with a Kelvin sign as the :marker pseudo-element so its descendant combinator is normalized', () => {
  assert.equal(
    normalizeList('a:mar\\212A er  b', false, false),
    'a:mar\\212A er b'
  );
});

test('keeps the descendant combinator spelling after the real :marker pseudo-element', () => {
  assert.equal(normalizeList('a:marker  b', false, false), 'a:marker  b');
});

test('keeps an uppercase :MARKER as written because the selector with its descendant combinator is invalid', () => {
  assert.equal(normalizeList('a:MARKER  b', false, false), 'a:MARKER  b');
});

test('lowercases a pseudo-class name', () => {
  assert.equal(normalizeList('a:HOVER', false, false), 'a:hover');
});

test('lowercases a functional pseudo-element name and keeps the case of its argument', () => {
  assert.equal(normalizeList('a::PART(Foo)', false, false), 'a::part(Foo)');
});

test('keeps a custom selector because its name is case-sensitive', () => {
  assert.equal(normalizeList(':--Heading', false, false), ':--Heading');
});

test('keeps a pseudo-class name with an escape inside it because escaped names are left as written', () => {
  assert.equal(normalizeList('a:ho\\76 er', false, false), 'a:ho\\76 er');
});

test('keeps a pseudo-class name starting with an escape because escaped names are left as written', () => {
  assert.equal(normalizeList('a:\\48OVER', false, false), 'a:\\48OVER');
});

test('keeps an unknown pseudo-class function because it is output as written', () => {
  assert.equal(normalizeList(':GLOBAL(.Foo)', false, false), ':GLOBAL(.Foo)');
});

test('lowercases a pseudo-class name and keeps the case of the type selector', () => {
  assert.equal(
    normalizeList('linearGradient:HOVER', false, false),
    'linearGradient:hover'
  );
});

test('lowercases a functional pseudo-class name whose argument is unchanged', () => {
  assert.equal(normalizeList('a:NOT(.b)', false, false), 'a:not(.b)');
});
