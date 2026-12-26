import { describe, test } from 'node:test';
import { processCSSFactory } from '../../../../../util/testHelpers.js';
import { MERGE_TRANSFORMS, onlyTransform } from '../onlyTransform.js';

const merge = processCSSFactory(onlyTransform([...MERGE_TRANSFORMS]));

// The sweep takes the pair that shares the most first. These pin that order
// where the sweep skips counting or recounting what a pair shares.
describe('the order in which adjacent rules merge', () => {
  test(
    'keeps sharing a declaration ahead of a join with an empty rule, which adds nothing to it',
    merge.processCSS('.b{--w:2}.a{--w:2}.a{}', '.b,.a{--w:2}.a{}')
  );

  test(
    'joins the larger pair of one selector first when no rollback keeps the earlier pair apart',
    merge.processCSS(
      '.a{--v:revert-rule}.a{top:0}.a{--v:1}',
      '.a{--v:revert-rule;top:0}.a{--v:1}'
    )
  );

  test(
    'returns to an earlier pair that shares what a join of one selector added',
    merge.processCSS(
      '.d{--v:1;top:0}.b{top:0;--w:2}.a{margin-top:2px}.a{top:0}',
      '.d{--v:1}.d,.b,.a{top:0}.b{--w:2}.a{margin-top:2px}'
    )
  );

  test(
    'returns to an earlier group that a join of one selector lets run on into the next rule',
    merge.processCSS(
      '.a{top:0;order:4}.ffffffff{top:0;left:0}.c{top:0}.c{--u:1}.b{top:0}',
      '.a{order:4}.a,.ffffffff,.c,.b{top:0}.ffffffff{left:0}.c{--u:1}'
    )
  );

  test(
    'joins a rule with a later one ahead of an equal count from a join with an empty rule',
    merge.processCSS(
      '.a{order:4}.b{order:4}.b{--v:1}.b{}.cccccccc{--v:1;order:4}',
      '.a{order:4}.b,.cccccccc{order:4;--v:1}'
    )
  );

  test(
    'retries a pair of one selector once sharing took out the declaration that tied it',
    merge.processCSS(
      '.a,.b{left:revert-rule}.a,.b{left:0;order:4}.a{left:0}',
      '.a,.b{left:revert-rule;order:4}.a,.b{left:0}'
    )
  );
});
