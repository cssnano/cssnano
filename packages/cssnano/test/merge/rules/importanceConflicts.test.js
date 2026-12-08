import { test } from 'node:test';
import { processCSSFactory } from '../../../../../util/testHelpers.js';
import { onlyTransform } from '../onlyTransform.js';
const plugin = onlyTransform(['mergeRules']);

const { processCSS, passthroughCSS } = processCSSFactory(plugin);

test(
  'should move an important block down past a normal write, which the important declaration beats in any order',
  processCSS(
    '@media print{.a{color:red!important}}.a{color:blue}@media print{.b{color:green}}',
    '.a{color:blue}@media print{.a{color:red!important}.b{color:green}}'
  )
);

test(
  'should not move a normal block down past a normal write of the same property',
  passthroughCSS(
    '@media print{.a{color:red}}.a{color:blue}@media print{.b{color:green}}'
  )
);

test(
  'should not share an important declaration past an important one that a shared rule gained for the same element',
  processCSS(
    'h1{color:blue!important}h2{color:red!important}p{top:0}h3{color:red!important}p{left:0}h3,h4{color:blue!important}',
    'h1{color:blue!important}h2,h3{color:red!important}p{top:0;left:0}h3,h4{color:blue!important}'
  )
);
