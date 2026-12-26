import { test } from 'node:test';
import { processCSSFactory } from '../../../../../util/testHelpers.js';
import { onlyTransform } from '../onlyTransform.js';
const plugin = onlyTransform(['mergeRules']);

const { processCSS, passthroughCSS } = processCSSFactory(plugin);

// `revert-rule` rolls a property back to what the rules before its own set, so
// moving a declaration into or out of that rule changes the value it gives.

test(
  'should not merge a rule with the revert-rule keyword into the rule before it, whose value it rolls back to',
  passthroughCSS('.a{color:red}.a{color:revert-rule}')
);

test(
  'should not merge a rule into the rule before it that holds revert-rule',
  passthroughCSS('.a{color:revert-rule}.a{color:red}')
);

test(
  'should not share revert-rule between rules, because it would no longer roll back the declaration left behind',
  passthroughCSS('.a{color:blue;color:revert-rule}.b{color:revert-rule}')
);

test(
  'should not share the fallback of a revert-rule declaration, because it would no longer be rolled back',
  passthroughCSS('.a{color:blue}.b{color:blue;color:revert-rule}')
);

test(
  'should not join rules of the same selector when a shorthand set to revert-rule rolls back a longhand',
  passthroughCSS('.a{margin-top:1px}.b{top:0}.a{margin:revert-rule}')
);

test(
  'should not merge rules when revert-rule is the fallback of a var()',
  passthroughCSS('.a{color:red}.a{color:var(--x,revert-rule)}')
);

test(
  'should not merge a rule with revert-rule in upper case',
  passthroughCSS('.a{color:red}.a{color:REVERT-RULE}')
);

test(
  'should not merge rules with revert-rule in a media block',
  passthroughCSS('@media print{.a{color:red}.a{color:revert-rule}}')
);

test(
  'should not move a media block down past a write whose override revert-rule takes back',
  passthroughCSS(
    '@media print{.a{width:1px}}.b{width:2px}@media print{.b{width:3px;width:revert-rule}}'
  )
);

test(
  'should merge the other rules of a stylesheet that holds revert-rule',
  processCSS(
    '.a{color:red}.a{top:0}.b{color:revert-rule}',
    '.a{color:red;top:0}.b{color:revert-rule}'
  )
);

test(
  'should merge rules whose selector or string holds the text revert-rule',
  processCSS(
    '.revert-rule{content:"revert-rule"}.revert-rule{top:0}',
    '.revert-rule{content:"revert-rule";top:0}'
  )
);
