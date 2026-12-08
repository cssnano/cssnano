import assert from 'node:assert/strict';
import { test } from 'node:test';
import postcss from 'postcss';
import AtRuleOrder from '../../../src/merge/rules/atRuleOrder.js';
import MergeState from '../../../src/merge/rules/mergeState.js';
import { createRunContext } from '../../../src/run/runContext.js';
import { entryOf, buildTestRecords } from './liveRecords.js';

test('at-rule order: move counts the at-rules of a block from its new position', () => {
  const root = postcss.parse('@media print{@keyframes k{to{top:0}}}');
  const state = new MergeState(['chrome 120'], createRunContext());
  state.records = buildTestRecords(root, state);
  const block = entryOf(state.records, root.first);
  const order = new AtRuleOrder();
  order.move(state.records, block, 2);
  assert.equal(order.reorders(state.records, block, 1), true);
});
