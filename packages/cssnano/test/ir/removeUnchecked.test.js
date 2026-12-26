import assert from 'node:assert/strict';
import { test } from 'node:test';
import { removeUnchecked } from '../../src/ir/treeEdits.js';
import { recordsOf, ruleRecordOf } from '../merge/rules/liveRecords.js';

/** @import {Container, Rule} from 'postcss' */

/**
 * @param {string} css a rule that holds one nested rule
 * @return {() => void} the unchecked removal of that nested rule
 */
function removingNestedRule(css) {
  const { root, state } = recordsOf(css, true);
  const [outer] = /** @type {Container} */ (root).nodes;
  const nested = /** @type {Rule} */ (
    /** @type {Rule} */ (outer).nodes.find((node) => node.type === 'rule')
  );
  const { index } = ruleRecordOf(state.records, nested);
  return () => removeUnchecked(state.records, index);
}

test('removeUnchecked should throw under checks when the removal joins two runs that stay apart', () => {
  assert.throws(
    removingNestedRule('.a{color:red;.b{}color:revert-rule}'),
    /joins two runs/v
  );
});

test('removeUnchecked should remove a rule between independent declarations', () => {
  assert.doesNotThrow(removingNestedRule('.a{color:red;.b{}top:revert-rule}'));
});
