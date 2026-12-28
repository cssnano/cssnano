import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyTokenEdits } from '../../src/plugins/postcss-minify-gradients/lib/positions.js';
import { tokens } from '../../src/utils/value.js';

test('overlapping edits give back the very list they were given', () => {
  const input = tokens('red 0%');
  const output = applyTokenEdits(input, [
    { start: 0, end: 2, tokens: [] },
    { start: 1, end: 3, tokens: [] },
  ]);
  assert.equal(output, input);
});
