import { describe, test } from 'node:test';
import { processCSSFactory } from '../../../../../util/testHelpers.js';
import { onlyTransform } from '../onlyTransform.js';
const plugin = onlyTransform(['mergeRules']);

const { processCSS, passthroughCSS } = processCSSFactory(plugin);

// `revert-rule` rolls a property back to the value it would have if its rule
// were absent, so a join or a split must not tie it to what it did not reach.

describe('rule merging with revert-rule', () => {
  test(
    'keeps apart a rollback from the rule whose value it rolls back to',
    passthroughCSS('.a{color:red}.a{color:revert-rule}')
  );

  test(
    'keeps apart an important rollback, which removes its rule all the same',
    passthroughCSS('.a{color:red}.a{color:revert-rule!important}')
  );

  test(
    'keeps apart a shorthand that rolls back a longhand',
    passthroughCSS('.a{background-color:red}.a{background:revert-rule}')
  );

  test(
    'keeps apart a rule that sets what an earlier rule rolls back',
    passthroughCSS('.a{color:revert-rule}.a{color:red}')
  );

  test(
    'keeps apart a var() that falls back to revert-rule',
    passthroughCSS('.a{color:red}.a{color:var(--x,revert-rule)}')
  );

  test(
    'keeps apart a custom function, whose result may be revert-rule',
    passthroughCSS('.a{color:red}.a{color:--f()}')
  );

  test(
    'keeps apart an attr() type, whose value may be revert-rule',
    passthroughCSS('.a{color:red}.a{color:attr(data-c type(*))}')
  );

  test(
    'keeps apart an attr() whose type a substitution gives, which may be revert-rule',
    passthroughCSS('.a{color:red}.a{color:attr(x var(--t))}')
  );

  test(
    'joins an attr() string, which cannot give a keyword',
    processCSS(
      '.a{content:"x"}.a{content:attr(x)}',
      '.a{content:"x";content:attr(x)}'
    )
  );

  test(
    'joins rules whose declarations are independent',
    processCSS('.a{color:revert-rule}.a{top:0}', '.a{color:revert-rule;top:0}')
  );

  test(
    'joins identical rules that hold revert-rule, under both selectors',
    processCSS(
      '.a{color:revert-rule}.b{color:revert-rule}',
      '.a,.b{color:revert-rule}'
    )
  );

  test(
    'does not split out a rollback from the declaration it rolls back',
    passthroughCSS('.a{color:blue;color:revert-rule}.b{color:revert-rule}')
  );

  test(
    'does not split out a declaration that the rule it leaves rolls back',
    passthroughCSS('.abcdefg{color:blue}.hijklmn{color:blue;color:revert-rule}')
  );

  test(
    'keeps a same-selector pair that shares a declaration but cannot join',
    processCSS(
      '.a{background-color:blue}.a{background-color:blue;background:revert-rule}',
      '.a{background-color:blue}.a{background-color:blue;background:revert-rule}'
    )
  );

  test(
    'does not join a rule to an earlier group past a declaration it rolls back',
    passthroughCSS(
      '.a{width:10px}.b{top:0}.c{width:10px;top:1px;width:revert-rule}'
    )
  );

  test(
    'keeps apart media blocks whose own declarations are not independent',
    passthroughCSS(
      '@scope (.a){@media print{color:red}@media print{color:revert-rule}}'
    )
  );

  test(
    'joins no rules around the runs of a block that rolls its own declarations back',
    passthroughCSS(
      '@scope (.a){.b{top:0}color:red;.b{left:0}color:revert-rule}'
    )
  );

  test(
    'joins no blocks around the runs of a rule that rolls its own declarations back',
    passthroughCSS(
      '@scope (.a){@media print{.c{top:0}}color:red;@media print{.c{left:0}}color:revert-rule}'
    )
  );

  test(
    'gives no selector to a rule that stands between two runs',
    passthroughCSS(
      '@scope (.a){.bbbbbbbb{width:10px}color:red;.cccccccc{width:10px}color:revert-rule}'
    )
  );

  test(
    'keeps an emptied media block between two runs',
    passthroughCSS(
      '@scope (.a){color:red;@media print{.b{top:0}}color:revert-rule;.b{top:0}}'
    )
  );

  test(
    'does not move a media block down past a write whose override rolls back',
    passthroughCSS(
      '@media print{.a{width:1px}}.b{width:2px}@media print{.b{width:revert-rule}}'
    )
  );

  test(
    'does not move a media block down past a write whose override is taken back',
    passthroughCSS(
      '@media print{.a{width:1px}}.b{width:2px}@media print{.b{width:3px;width:revert-rule}}'
    )
  );

  test(
    'merges the other rules of a stylesheet that holds revert-rule',
    processCSS(
      '.a{color:red}.a{top:0}.b{color:revert-rule}',
      '.a{color:red;top:0}.b{color:revert-rule}'
    )
  );
});
