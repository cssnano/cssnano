import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyTokenEdits } from '../../src/plugins/postcss-minify-gradients/lib/positions.js';
import { tokens } from '../../src/utils/value.js';
import minifyGradients from '../../src/plugins/postcss-minify-gradients/index.js';
import {
  oneStagePlugin,
  processCSSFactory,
} from '../../../../util/testHelpers.js';

const { processCSS } = processCSSFactory(oneStagePlugin(minifyGradients));

test('overlapping edits give back the very list they were given', () => {
  const input = tokens('red 0%');
  const output = applyTokenEdits(input, [
    { start: 0, end: 2, tokens: [] },
    { start: 1, end: 3, tokens: [] },
  ]);
  assert.equal(output, input);
});

test(
  'should keep a zeroed position apart from the position it touches',
  processCSS(
    'a{background:linear-gradient(red 10%,blue 5%5px)}',
    'a{background:linear-gradient(red 10%,blue 0 5px)}'
  )
);

test(
  'should keep `0` apart from a unit it touches, which stays invalid',
  processCSS(
    'a{background:linear-gradient(red 10%,blue 5%px)}',
    'a{background:linear-gradient(red 10%,blue 0 px)}'
  )
);

test(
  'should keep `0` apart from `e3`, which would read as a zero',
  processCSS(
    'a{background:linear-gradient(red 10%,blue 5%e3)}',
    'a{background:linear-gradient(red 10%,blue 0 e3)}'
  )
);

test(
  'should keep `0` apart from a `%` it touches, which stays invalid',
  processCSS(
    'a{background:linear-gradient(red 10%,blue 5%%)}',
    'a{background:linear-gradient(red 10%,blue 0 %)}'
  )
);

test(
  'should keep two zeroed positions apart',
  processCSS(
    'a{background:linear-gradient(red 10%,blue 5%-5%)}',
    'a{background:linear-gradient(red 10%,blue 0 0)}'
  )
);

test(
  'should zero a position that touches a number, with a space between them',
  processCSS(
    'a{background:linear-gradient(red 0,blue 0-1px)}',
    'a{background:linear-gradient(red,blue 0 0)}'
  )
);
