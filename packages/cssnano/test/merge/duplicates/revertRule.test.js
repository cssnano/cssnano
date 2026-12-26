import { test } from 'node:test';
import { processCSSFactory } from '../../../../../util/testHelpers.js';
import { onlyTransform } from '../onlyTransform.js';
const plugin = onlyTransform(['discardDuplicates']);

const { processCSS, passthroughCSS } = processCSSFactory(plugin);

test(
  'should keep a declaration that a later rule repeats before revert-rule, which rolls the repeat back',
  passthroughCSS('.a{color:red}.b{top:0}.a{color:red;color:revert-rule}')
);

test(
  'should keep revert-rule in a rule when a later rule repeats it, because it rolls back only its own rule',
  passthroughCSS(
    '.a{color:red;color:revert-rule}.b{top:0}.a{color:revert-rule}'
  )
);

test(
  'should keep a nested declaration that a later media block repeats before revert-rule',
  passthroughCSS(
    '.a{@media print{color:red}@media print{color:red;color:revert-rule}}'
  )
);

test(
  'should keep a declaration before a nested rule when the declarations after it repeat it before revert-rule',
  passthroughCSS('.a{color:red;.b{top:0}color:red;color:revert-rule}')
);

test(
  'should remove a duplicate declaration around a rule that holds revert-rule',
  processCSS(
    '.a{color:red}.b{color:revert-rule}.a{color:red}',
    '.b{color:revert-rule}.a{color:red}'
  )
);
