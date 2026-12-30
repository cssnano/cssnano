import {} from '../../../src/ir/blockChildren.js';
import { NO_AT_RULE } from '../../../src/ir/atRuleKinds.js';
import { COMMENT, NO_PRELUDE, NodeEntry } from '../../../src/ir/blockRecord.js';
import assert from 'node:assert/strict';
import { test } from 'node:test';
/** @import MergeState from '../../../src/merge/rules/mergeState.js' */
import RuleSequence from '../../../src/merge/rules/ruleSequence.js';
import {
  blockRecordOf,
  ruleRecordOf,
  placeUnlinked,
  recordsOf,
} from './liveRecords.js';

/** @import {Root} from 'postcss' */

/**
 * @param {string} css
 * @return {{root: Root, state: MergeState}}
 */
function setup(css) {
  const { root, state } = recordsOf(css, true);
  return { root, state };
}

test('a sweep should unlink an at-rule block that its move emptied', () => {
  const { root, state } = setup('p{color:red}@layer a{b{width:1px}}');
  const { records } = state;
  const [p, layer] = /** @type {any[]} */ (root.nodes);
  const block = blockRecordOf(records, layer);
  new RuleSequence(records).moveIntoParent(
    records,
    ruleRecordOf(records, p).index,
    ruleRecordOf(records, layer.first).index
  );
  assert.equal(records.links.childCount(block.index), 0);
  assert.equal(records.links.parentOf(block.index), -1);
});

test('linking an entry into an at-rule block that a sweep unlinked should throw under checks', () => {
  const { root, state } = setup('p{color:red}@layer a{b{width:1px}}');
  const { records } = state;
  const [p, layer] = /** @type {any[]} */ (root.nodes);
  const block = blockRecordOf(records, layer);
  new RuleSequence(records).moveIntoParent(
    records,
    ruleRecordOf(records, p).index,
    ruleRecordOf(records, layer.first).index
  );
  const comment = placeUnlinked(
    records,
    records.root.index,
    new NodeEntry(COMMENT, '', NO_AT_RULE, '', false, NO_PRELUDE)
  );
  assert.throws(
    () => records.moveLast(block.index, comment.index),
    /outside the tree/v
  );
});

test('a sweep should leave an at-rule block that was empty when the sweep started in the tree', () => {
  const { root, state } = setup('@layer a{}p{color:red}q{width:1px}');
  const { records } = state;
  const [layer, p, q] = /** @type {any[]} */ (root.nodes);
  const block = blockRecordOf(records, layer);
  const sequence = new RuleSequence(records);
  const pIndex = ruleRecordOf(records, p).index;
  const qIndex = ruleRecordOf(records, q).index;
  sequence.replacePair(records, pIndex, { first: [pIndex], second: [qIndex] });
  assert.equal(records.links.childCount(block.index), 0);
  assert.equal(records.links.parentOf(block.index), records.root.index);
});
