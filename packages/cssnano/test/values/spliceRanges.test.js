import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spliceRanges } from '../../src/values/spliceRanges.js';
import { tokensText } from '../../src/values/tokensText.js';
import { tokens } from '../../src/utils/value.js';

test('spliceRanges replaces ascending ranges by their indexes before the call', () => {
  const list = tokens('a b c d');
  const [a, , , , , , d] = list;
  const result = spliceRanges(list, [
    { start: 2, end: 3, tokens: [a, a] },
    { start: 4, end: 5, tokens: [d] },
  ]);
  assert.equal(tokensText(result), 'a ' + 'aa' + ' ' + 'd' + ' d');
});

test('spliceRanges returns a copy of the list when there are no edits', () => {
  const list = tokens('a b');
  const result = spliceRanges(list, []);
  assert.deepEqual(result, list);
  assert.notEqual(result, list);
});

test('spliceRanges does not change the list it reads', () => {
  const list = tokens('a b');
  const before = [...list];
  spliceRanges(list, [{ start: 0, end: 1, tokens: [] }]);
  assert.deepEqual(list, before);
});

/** @param {string} css @param {[number, number, string][]} ranges */
function spliced(css, ranges) {
  const edits = ranges.map(([start, end, text]) => ({
    start,
    end,
    tokens: tokens(text),
  }));
  return tokensText(spliceRanges(tokens(css), edits));
}

test('spliceRanges puts a space before an edit that would join the token before it', () => {
  assert.equal(spliced('a#f00', [[1, 2, 'red']]), 'a red');
});

test('spliceRanges puts a space after an edit that would join the token after it', () => {
  assert.equal(spliced('#f00(', [[0, 1, 'red']]), 'red (');
});

test('spliceRanges puts a space across a deletion whose sides would join', () => {
  assert.equal(spliced('a/**/b', [[1, 2, '']]), 'a b');
});

test('spliceRanges puts a space between two neighbouring edits that would join', () => {
  const css = '5%-5%';
  assert.equal(
    spliced(css, [
      [0, 1, '0'],
      [1, 2, '0'],
    ]),
    '0 0'
  );
});

test('spliceRanges adds no space where an edit leaves tokens apart', () => {
  assert.equal(spliced('a(#f00)', [[1, 2, 'red']]), 'a(red)');
});

test('spliceRanges ends a hex escape before the space, as the escape would take in a single one', () => {
  assert.equal(spliced('\\9#f00', [[1, 2, 'red']]), '\\9  red');
});

test('spliceRanges adds one space after a `\\` that is itself escaped', () => {
  assert.equal(spliced('a\\\\9#f00', [[1, 2, 'red']]), 'a\\\\9 red');
});
