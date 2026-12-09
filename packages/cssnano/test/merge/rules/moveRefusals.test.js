import { test } from 'node:test';
import { processCSSFactory } from '../../../../../util/testHelpers.js';
import { onlyTransform } from '../onlyTransform.js';

const plugin = onlyTransform(['mergeRules']);

const { processCSS, passthroughCSS } = processCSSFactory(plugin);

test(
  'should not join two media blocks when the later one holds a barrier at-rule, though the earlier one could move down',
  processCSS(
    '@media print{.a{color:red}}.b{width:1px}@media print{@foo bar;}',
    '@media print{.a{color:red}}.b{width:1px}@media print{@foo bar;}'
  )
);

test(
  'should join a media block down past a later one that holds a keyframes reordered past the earlier keyframes',
  processCSS(
    '@media print{.a{color:red}}@keyframes k{to{top:0}}@media print{@keyframes k{to{width:0}}}',
    '@keyframes k{to{top:0}}@media print{.a{color:red}@keyframes k{to{width:0}}}'
  )
);

test(
  'should not join across a barrier at-rule between two rules, though the rules would not conflict',
  processCSS(
    '.a{color:red}@foo bar;.a{height:1px}',
    '.a{color:red}@foo bar;.a{height:1px}'
  )
);

test(
  'should not move a block down across a write that a later block rule overrides, when that later block holds a barrier',
  passthroughCSS(
    '@media print{.a{width:1px}}.a{width:2px}@media print{.a{width:3px}@foo bar;}'
  )
);
