import { test } from 'node:test';
import { processCSSFactory } from '../../../../../util/testHelpers.js';
import { onlyTransform } from '../onlyTransform.js';
const plugin = onlyTransform(['mergeRules']);

const { processCSS, passthroughCSS } = processCSSFactory(plugin);

// A move past a write in between is kept only when that write cannot change the
// cascade: a later block rule with the same selector list overrides it.

test(
  'should refuse an up-move of a block across a write that a later rule overrides, when another write it passes is not overridden',
  passthroughCSS(
    '@media print{.a{width:1px}}.a{width:2px}.a,.b{width:5px}@media print{.a{width:3px}}'
  )
);

test(
  'should move a block down across a write that a later block rule overrides',
  processCSS(
    '@media print{.a{width:1px}}.a{width:2px}@media print{.a{width:3px}}',
    '.a{width:2px}@media print{.a{width:1px;width:3px}}'
  )
);

// Only rules that nest nothing join, so the nested `.a,.b` rule, which would
// override the write `.a,.b{width:2px}`, does not let `.a{width:1px}` move down.
test(
  'should not join a rule with a later rule that nests a rule, even one that overrides the write between',
  passthroughCSS('.a{width:1px}.a,.b{width:2px}.a{width:3px;.a,.b{width:4px}}')
);

test(
  'should join @media blocks around a rule when they hold @font-face',
  processCSS(
    '@media print{@font-face{font-family:x}}.a{color:red}@media print{@font-face{font-family:y}}',
    '@media print{@font-face{font-family:x}@font-face{font-family:y}}.a{color:red}'
  )
);

test(
  'should join @media blocks around a rule when they hold @keyframes',
  processCSS(
    '@media print{@keyframes k{from{top:0}}}.a{color:red}@media print{@keyframes j{to{top:1px}}}',
    '@media print{@keyframes k{from{top:0}}@keyframes j{to{top:1px}}}.a{color:red}'
  )
);
