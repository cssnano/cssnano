import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tokens } from '../../src/utils/value.js';
import { tokensJoin } from '../../src/values/touchingTokens.js';

/** A lone `\` is left out: only a newline, not a space, keeps it apart. */
const spellings = [
  ['a', 'e', 'e3', '-x', '--y', '\\31 a', 'url(a)', 'url(a b)', 'f(', '@m'],
  ['#1', '#a', '0', '1', '1.5', '+1', '-1', '.5', '+.5', '-.5', '1e3', '1E+2'],
  ['1e', '1.5E', '1e3e', '1ee', '1e\\ ', '1px', '-1px', '+1px', '.5px', '5%'],
  ['-5%', '+5%', '.5%', '+', '-', '.', '#', '@', '/', '*', '%', '>', '<', '!'],
  ['(', ')', '[', ']', '{', '}', ',', ':', ';', ' ', '/*c*/', '"a"', '-->'],
  ['<!--', '--'],
].flat();

const singles = spellings.map((spelling) => {
  const list = tokens(spelling);
  assert.equal(list.length, 1, spelling);
  return list[0];
});

/** @param {ReturnType<typeof tokens>} list */
const read = (list) => list.map((token) => [token[0], token[1]]);

test('tokensJoin is true exactly when two tokens written together read back differently', () => {
  const wrong = [];
  for (const left of singles) {
    for (const right of singles) {
      // Two spaces read as one, which means the same.
      if (left[1] === ' ' && right[1] === ' ') continue;
      const reread = read(tokens(left[1] + right[1]));
      const joins =
        JSON.stringify(reread) !== JSON.stringify(read([left, right]));
      if (tokensJoin(left, right) !== joins) wrong.push([left[1], right[1]]);
    }
  }
  assert.deepEqual(wrong, []);
});
