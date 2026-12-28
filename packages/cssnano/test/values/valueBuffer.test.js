import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TokenType } from '@csstools/css-tokenizer';
import { ValueBuffer } from '../../src/values/valueBuffer.js';
import { ident } from '../../src/values/tokenConstructors.js';

test('ValueBuffer.text returns the source text before any edit', () => {
  assert.equal(new ValueBuffer('a b').text(), 'a b');
});

test('ValueBuffer.tokens tokenizes the source text before any edit', () => {
  assert.deepEqual(
    new ValueBuffer('a b').tokens().map((token) => token[0]),
    [TokenType.Ident, TokenType.Whitespace, TokenType.Ident]
  );
});

test('ValueBuffer.tokens returns the same list until an edit', () => {
  const buffer = new ValueBuffer('a b');
  assert.equal(buffer.tokens(), buffer.tokens());
});

test('ValueBuffer returns the shared list until the first edit', () => {
  const shared = new ValueBuffer('a b').tokens();
  const buffer = new ValueBuffer('a b', undefined, shared);
  assert.equal(buffer.tokens(), shared);
});

test('ValueBuffer.replaceRanges leaves a list tokens() returned earlier unchanged', () => {
  const buffer = new ValueBuffer('a b');
  const earlier = buffer.tokens();
  const before = earlier.slice();
  buffer.replaceRanges([{ start: 2, end: 3, tokens: [ident('c')] }]);
  assert.equal(buffer.text(), 'a c');
  assert.deepEqual(earlier, before);
});

test('ValueBuffer.replaceRanges leaves the shared list unchanged', () => {
  const shared = Object.freeze(new ValueBuffer('a b').tokens().slice());
  const before = shared.slice();
  const buffer = new ValueBuffer('a b', undefined, shared);
  buffer.replaceRanges([{ start: 2, end: 3, tokens: [ident('c')] }]);
  assert.equal(buffer.text(), 'a c');
  assert.deepEqual(shared, before);
});

test('ValueBuffer.structure returns the bracket structure of the source before any edit', () => {
  assert.notEqual(new ValueBuffer('f(a)').structure(), undefined);
});

test('ValueBuffer.structure is undefined for an unclosed bracket in the source', () => {
  assert.equal(new ValueBuffer('f(a').structure(), undefined);
});

test('ValueBuffer.replaceRanges makes text reflect the replacement', () => {
  const buffer = new ValueBuffer('a b');
  buffer.replaceRanges([{ start: 2, end: 3, tokens: [ident('c')] }]);
  assert.equal(buffer.text(), 'a c');
});

test('ValueBuffer.replaceRanges removes tokens when given no replacement', () => {
  const buffer = new ValueBuffer('a b');
  buffer.replaceRanges([{ start: 0, end: 2, tokens: [] }]);
  assert.equal(buffer.text(), 'b');
});

test('ValueBuffer.replaceRanges applies edits given from last to first', () => {
  const buffer = new ValueBuffer('a b c');
  buffer.replaceRanges([{ start: 4, end: 5, tokens: [ident('d')] }]);
  buffer.replaceRanges([{ start: 0, end: 1, tokens: [ident('x')] }]);
  assert.equal(buffer.text(), 'x b d');
});

test('ValueBuffer.replaceRanges accepts a replacement longer than the argument limit', () => {
  const count = 200_000;
  const buffer = new ValueBuffer('a');
  buffer.replaceRanges([
    {
      start: 0,
      end: 1,
      tokens: Array.from({ length: count }, () => ident('b')),
    },
  ]);
  assert.equal(buffer.tokens().length, count);
  assert.equal(buffer.text(), 'b'.repeat(count));
});

test('ValueBuffer.replaceRanges makes the structure undefined when the edit unbalances the brackets', () => {
  const buffer = new ValueBuffer('f(a)');
  buffer.replaceRanges([{ start: 2, end: 3, tokens: [ident('x')] }]);
  assert.equal(buffer.structure(), undefined);
});

test('ValueBuffer.text returns the serialized text of an edited buffer', () => {
  const buffer = new ValueBuffer('a b');
  buffer.replaceRanges([{ start: 2, end: 3, tokens: [ident('c')] }]);
  assert.equal(buffer.text(), 'a c');
});

test('ValueBuffer.text keeps the text of several edits in their source order', () => {
  const buffer = new ValueBuffer('a b');
  buffer.replaceRanges([{ start: 1, end: 2, tokens: [ident('y')] }]);
  buffer.replaceRanges([{ start: 0, end: 1, tokens: [ident('z')] }]);
  assert.equal(buffer.text(), 'z y b');
});

test('ValueBuffer.isEdited is false until an edit', () => {
  const buffer = new ValueBuffer('a b');
  buffer.tokens();
  assert.equal(buffer.isEdited(), false);
  buffer.replaceRanges([{ start: 0, end: 1, tokens: [ident('x')] }]);
  assert.equal(buffer.isEdited(), true);
});

test('ValueBuffer.tokens reads a unicode-range value in the mode it was given', () => {
  const unicodeRangesAllowed = { unicodeRangesAllowed: true };
  assert.equal(
    new ValueBuffer('U+0-7F', unicodeRangesAllowed).tokens()[0][0],
    TokenType.UnicodeRange
  );
  assert.notEqual(
    new ValueBuffer('U+0-7F').tokens()[0][0],
    TokenType.UnicodeRange
  );
});

test('ValueBuffer.replaceAll gives the tokens their positions in the new text', () => {
  const buffer = new ValueBuffer('a b');
  buffer.replaceAll([ident('xyz'), ident('d')]);
  const last = buffer.tokens().at(-1);
  assert.equal(buffer.text().slice(last[2], last[3] + 1), 'd');
});

test('ValueBuffer.replaceAll accepts a frozen list whose positions are right', () => {
  const list = Object.freeze(new ValueBuffer('c d').tokens().slice());
  const buffer = new ValueBuffer('a b');
  buffer.replaceAll(list);
  assert.equal(buffer.text(), 'c d');
});

test('ValueBuffer.replaceAll leaves a list tokens() returned earlier unchanged', () => {
  const buffer = new ValueBuffer('a b');
  const earlier = buffer.tokens();
  const before = earlier.slice();
  buffer.replaceAll([ident('c')]);
  assert.deepEqual(earlier, before);
});

test('ValueBuffer.replaceAll makes the text and the structure read the new list', () => {
  const buffer = new ValueBuffer('f(a)');
  buffer.text();
  buffer.structure();
  buffer.replaceAll(new ValueBuffer('g(b').tokens().slice());
  assert.deepEqual(
    [buffer.text(), buffer.structure(), buffer.isEdited()],
    ['g(b', undefined, true]
  );
});

/**
 * @param {string} source
 * @param {{start: number, end: number, tokens: import('@csstools/css-tokenizer').CSSToken[]}[]} edits
 * @return {string}
 */
function textAfterSingleEdits(source, edits) {
  const buffer = new ValueBuffer(source);
  for (const edit of edits.toReversed()) {
    buffer.replaceRanges([edit]);
  }
  return buffer.text();
}

test('ValueBuffer.replaceRanges applies ascending edits as the same edits made one at a time from last to first would', () => {
  const source = 'a b c d';
  const cases = {
    'an empty edit list': [],
    'adjacent edits': [
      { start: 0, end: 1, tokens: [ident('x')] },
      { start: 1, end: 2, tokens: [ident('y')] },
    ],
    'edits at both ends': [
      { start: 0, end: 1, tokens: [ident('x')] },
      { start: 6, end: 7, tokens: [ident('y')] },
    ],
    'a deletion': [{ start: 1, end: 2, tokens: [] }],
    'an insertion between tokens': [{ start: 2, end: 2, tokens: [ident('z')] }],
  };
  for (const [name, edits] of Object.entries(cases)) {
    const buffer = new ValueBuffer(source);
    buffer.replaceRanges(edits);
    assert.equal(buffer.text(), textAfterSingleEdits(source, edits), name);
  }
});

test('ValueBuffer.replaceRanges gives the tokens after an edit their positions in the new text', () => {
  const buffer = new ValueBuffer('a bc d');
  buffer.replaceRanges([{ start: 0, end: 1, tokens: [ident('xyz')] }]);
  const last = buffer.tokens().at(-1);
  assert.equal(buffer.text().slice(last[2], last[3] + 1), 'd');
});

test('ValueBuffer.replaceRanges puts insertions at one index before a replacement there', () => {
  const buffer = new ValueBuffer('a b');
  buffer.replaceRanges([
    { start: 2, end: 2, tokens: [ident('c')] },
    { start: 2, end: 3, tokens: [ident('d')] },
  ]);
  assert.equal(buffer.text(), 'a c d');
});

test('ValueBuffer.isTokenized is false until a reader asks for the tokens', () => {
  assert.equal(new ValueBuffer('a b').isTokenized(), false);
});

test('ValueBuffer.isTokenized is true once the tokens are read', () => {
  const buffer = new ValueBuffer('a b');
  buffer.tokens();
  assert.equal(buffer.isTokenized(), true);
});

test("ValueBuffer.replaceAll leaves the buffer unedited when given the buffer's own list", () => {
  const buffer = new ValueBuffer('a b');
  buffer.replaceAll(buffer.tokens());
  assert.equal(buffer.isEdited(), false);
});

test('ValueBuffer.replaceRanges keeps a replacement apart from the token before it', () => {
  const buffer = new ValueBuffer('a#b');
  buffer.replaceRanges([{ start: 1, end: 2, tokens: [ident('c')] }]);
  assert.equal(buffer.text(), 'a c');
});

test('ValueBuffer.replaceRanges keeps a replacement apart from the token after it', () => {
  const buffer = new ValueBuffer('#a(');
  buffer.replaceRanges([{ start: 0, end: 1, tokens: [ident('c')] }]);
  assert.equal(buffer.text(), 'c (');
});
