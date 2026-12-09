import { test } from 'node:test';
import { processCSSFactory } from '../../../../../util/testHelpers.js';
import { onlyTransform } from '../onlyTransform.js';

const plugin = onlyTransform(['mergeRules']);

const { processCSS } = processCSSFactory(plugin);

test(
  'should move a block down past a write to another element when the block holds a group nested in a rule',
  processCSS(
    '@media print{p{@media screen{color:red}}}h1{color:blue}@media print{h1{color:green}}',
    'h1{color:blue}@media print{p{@media screen{color:red}}h1{color:green}}'
  )
);

test(
  'should move a block up past a rule that sets a property of an element that no rule of the block sets',
  processCSS(
    '@media print{p{color:red}}p{color:blue}@media print{h1{color:red}p{top:0}}',
    '@media print{p{top:0}p,h1{color:red}}p{color:blue}'
  )
);
