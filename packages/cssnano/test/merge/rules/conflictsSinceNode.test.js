import assert from 'node:assert/strict';
import { test } from 'node:test';
import postcss from 'postcss';
import LastWriteIndex, {
  MOVE_BARRIER,
  MOVE_CONFLICT,
  MOVE_FREE,
  MOVE_REORDER,
} from '../../../src/merge/rules/lastWriteIndex.js';
import { PropertyNames } from '../../../src/ir/propertyTable.js';
import MergeState from '../../../src/merge/rules/mergeState.js';
import { createRunContext } from '../../../src/run/runContext.js';
import { childEntriesOf } from '../../../src/ir/blockChildren.js';
import { entryOf, buildTestRecords } from './liveRecords.js';

const names = new PropertyNames();
const write = (prop, important = false) => ({
  keys: names.keysOf(prop),
  important,
});

/**
 * The first node of `css`, with the records of its stylesheet.
 *
 * @param {string} css
 * @return {{node: any, records: import("../../../src/ir/blockRecords.js").BlockRecords}}
 */
function firstNodeWithRecords(css) {
  const root = postcss.parse(css);
  const mergeState = new MergeState(['chrome 120'], createRunContext());
  mergeState.records = buildTestRecords(root, mergeState);
  return { node: root.first, records: mergeState.records };
}

/**
 * The outcome of moving the first node of `css` past `position`, after the
 * writes that `writes` records at their positions.
 *
 * @param {string} css
 * @param {number} position
 * @param {(index: LastWriteIndex, records: import("../../../src/ir/blockRecords.js").BlockRecords) => void} [writes]
 * @return {number}
 */
function moveOutcome(css, position, writes = () => {}) {
  const { node, records } = firstNodeWithRecords(css);
  const index = new LastWriteIndex();
  writes(index, records);
  return index.conflictsSinceNode(records, entryOf(records, node), position);
}

test('conflictsSinceNode is free when no write follows the position', () => {
  assert.equal(
    moveOutcome('@media print{width:1px}', 0, (index) =>
      index.record(write('color'), 0)
    ),
    MOVE_FREE
  );
});

test('conflictsSinceNode reports a conflict with a write after the position', () => {
  assert.equal(
    moveOutcome('@media print{width:1px}', 0, (index) =>
      index.record(write('width'), 1, null)
    ),
    MOVE_CONFLICT
  );
});

test('conflictsSinceNode reports a conflict with a declaration in a conditional group nested in another', () => {
  assert.equal(
    moveOutcome('@media print{@supports (x:y){color:red}}', 0, (index) =>
      index.record(write('color'), 1)
    ),
    MOVE_CONFLICT
  );
});

test('conflictsSinceNode gives a rule record of a moved block its own element keys', () => {
  assert.equal(
    moveOutcome('h1{color:red}', 0, (index) =>
      index.record(write('color'), 1, ['h2'])
    ),
    MOVE_FREE
  );
});

test('conflictsSinceNode reports a write to the element of the rule of a declaration', () => {
  assert.equal(
    moveOutcome('h1{color:red}', 0, (index) =>
      index.record(write('color'), 1, ['h1'])
    ),
    MOVE_CONFLICT
  );
});

test('conflictsSinceNode checks a group nested in a rule with the rule element keys', () => {
  assert.equal(
    moveOutcome('p{@media screen{color:red}}', 0, (index) =>
      index.record(write('color'), 1, ['h1'])
    ),
    MOVE_FREE
  );
});

test('conflictsSinceNode checks a declaration of a group nested in a rule with the rule element keys for a write to the same element', () => {
  assert.equal(
    moveOutcome('p{@media screen{color:red}}', 0, (index) =>
      index.record(write('color'), 1, ['p'])
    ),
    MOVE_CONFLICT
  );
});

test('conflictsSinceNode checks each declaration of a block with the element keys of its own rule', () => {
  assert.equal(
    moveOutcome('@media print{h1{color:red}p{top:0}}', 0, (index) =>
      index.record(write('color'), 1, ['p'])
    ),
    MOVE_FREE
  );
});

test('conflictsSinceNode counts every write for a declaration of an unknown element rule', () => {
  assert.equal(
    moveOutcome('@media print{*{top:0}}', 0, (index) =>
      index.record(write('top'), 1, ['h2'])
    ),
    MOVE_CONFLICT
  );
});

test('conflictsSinceNode counts every write for a bare declaration of a conditional block', () => {
  assert.equal(
    moveOutcome('@media print{color:red}', 0, (index) =>
      index.record(write('color'), 1, ['h2'])
    ),
    MOVE_CONFLICT
  );
});

test('conflictsSinceNode reports a barrier at any depth of the node', () => {
  assert.equal(
    moveOutcome('@media print{@supports (x:y){@foo bar;}}', 0),
    MOVE_BARRIER
  );
});

test('conflictsSinceNode reports a barrier in a rule that the node nests', () => {
  assert.equal(moveOutcome('@media print{h1{@foo bar;}}', 0), MOVE_BARRIER);
});

test('conflictsSinceNode reports a barrier that follows a conflict in the node', () => {
  assert.equal(
    moveOutcome('@media print{width:1px;@foo bar;}', 0, (index) =>
      index.record(write('width'), 1, null)
    ),
    MOVE_BARRIER
  );
});

test('conflictsSinceNode reports a barrier among the siblings past the position as a conflict', () => {
  const { node, records } = firstNodeWithRecords(
    '@media print{width:1px}@foo bar;'
  );
  const [, barrier] = childEntriesOf(records, records.root.index);
  const index = new LastWriteIndex();
  index.recordNode(records, barrier, 2);
  assert.equal(
    index.conflictsSinceNode(records, entryOf(records, node), 1),
    MOVE_CONFLICT
  );
});

test('conflictsSinceNode reports a reorder of a transparent at-rule the node carries past a kind written after the position', () => {
  const { node, records } = firstNodeWithRecords(
    '@media print{@keyframes k{to{top:0}}}'
  );
  const block = entryOf(records, node);
  const index = new LastWriteIndex();
  index.recordNode(records, block, 2);
  assert.equal(index.conflictsSinceNode(records, block, 1), MOVE_REORDER);
});

test('conflictsSinceNode reports a reorder over a conflict in the same node', () => {
  const { node, records } = firstNodeWithRecords(
    '@media print{@keyframes k{to{top:0}}width:1px}'
  );
  const block = entryOf(records, node);
  const index = new LastWriteIndex();
  index.recordNode(records, block, 3);
  assert.equal(index.conflictsSinceNode(records, block, 1), MOVE_REORDER);
});

test('conflictsSinceNode reports a reorder that follows a conflict in the same node', () => {
  const { node, records } = firstNodeWithRecords(
    '@media print{width:1px;@keyframes k{to{top:0}}}'
  );
  const block = entryOf(records, node);
  const index = new LastWriteIndex();
  index.recordNode(records, block, 3);
  assert.equal(index.conflictsSinceNode(records, block, 1), MOVE_REORDER);
});

test('conflictsSinceNode ignores a comment in the node', () => {
  assert.equal(moveOutcome('@media print{/* note */width:1px}', 0), MOVE_FREE);
});

test('conflictsSinceNode does not count a write at the position itself', () => {
  assert.equal(
    moveOutcome('@media print{top:0}', 0, (index) =>
      index.record(write('top'), 0)
    ),
    MOVE_FREE
  );
});
