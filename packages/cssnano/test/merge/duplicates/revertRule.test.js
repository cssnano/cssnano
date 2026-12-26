import { describe, test } from 'node:test';
import { processCSSFactory } from '../../../../../util/testHelpers.js';
import { onlyTransform } from '../onlyTransform.js';
const plugin = onlyTransform(['discardDuplicates']);

const { processCSS, passthroughCSS } = processCSSFactory(plugin);

describe('duplicate discarding with revert-rule', () => {
  test(
    'keeps a declaration that a later rule repeats and rolls back',
    passthroughCSS('.a{color:red}.b{top:0}.a{color:red;color:revert-rule}')
  );

  test(
    'keeps a rollback that shares its rule with what it rolls back',
    passthroughCSS(
      '.a{color:red;color:revert-rule}.b{top:0}.a{color:revert-rule}'
    )
  );

  test(
    'keeps a nested declaration that a later media block repeats and rolls back',
    passthroughCSS(
      '.a{@media print{color:red}@media print{color:red;color:revert-rule}}'
    )
  );

  test(
    'keeps a declaration that a later run repeats and rolls back',
    passthroughCSS('.a{color:red;.b{top:0}color:red;color:revert-rule}')
  );

  test(
    'keeps an emptied rule between two runs',
    processCSS(
      '.a{color:red;.b{top:0}color:revert-rule;.b{top:0}}',
      '.a{color:red;.b{}color:revert-rule;.b{top:0}}'
    )
  );

  test(
    'keeps an emptied rule that stands after a duplicate declaration, which is dropped after it',
    processCSS(
      '.a{top:0;.b{c:d}color:red;color:revert-rule;.b{c:d}}.a{top:0}',
      '.a{.b{}color:red;color:revert-rule;.b{c:d}}.a{top:0}'
    )
  );

  test(
    'keeps an emptied media block between two runs',
    processCSS(
      '@scope (.a){color:red;@media print{.b{top:0}}color:revert-rule;@media print{.b{top:0}}}',
      '@scope (.a){color:red;@media print{}color:revert-rule;@media print{.b{top:0}}}'
    )
  );

  test(
    'keeps a repeated statement between two runs',
    passthroughCSS('.a{color:red;@foo;color:revert-rule;@foo;}')
  );

  test(
    'keeps a repeated media block between two runs',
    passthroughCSS(
      '.a{color:red;@media print{}color:revert-rule;@media print{}}'
    )
  );

  test(
    'keeps a repeated media block after the last declaration, as between two runs',
    passthroughCSS(
      '.a{color:red;color:revert-rule;@media print{}@media print{}}'
    )
  );

  test(
    'keeps a repeated statement after the last declaration, as between two runs',
    passthroughCSS('.a{color:red;color:revert-rule;@foo;@foo;}')
  );

  test(
    'removes a duplicate declaration around a rule that holds revert-rule',
    processCSS(
      '.a{color:red}.b{color:revert-rule}.a{color:red}',
      '.b{color:revert-rule}.a{color:red}'
    )
  );
});
