import { declarationsOf } from '../../src/ir/blockChildren.js';
import {
  childNodesOf,
  replaceChildren,
  writeBack,
} from '../../src/ir/tree/writeBack.js';
import assert from 'node:assert/strict';
import { test } from 'node:test';
/** @import MergeState from '../../src/merge/rules/mergeState.js' */
import {
  appendToDeclarations,
  removeUnchecked,
  removeRules,
  takePlaceOf,
} from '../../src/ir/treeEdits.js';
import {
  ruleRecordOf,
  blockRecordOf,
  claimAt,
  nodesOf,
  recordsOf,
} from '../merge/rules/liveRecords.js';
import { adopt, removeDeclarations } from '../../src/ir/arenaEdits.js';

/** @import {BlockRecord} from '../../src/ir/blockRecord.js' */

/** @import {ChildNode, Container, Declaration, Rule} from 'postcss' */

// The records check the declarations they hold against the tree at each read,
// so an edit that leaves a record stale throws here.

/**
 * @param {string} css
 * @return {{root: import('postcss').Root, state: MergeState}}
 */
function setup(css) {
  const { root, state } = recordsOf(css, true);
  return { root, state };
}

/**
 * The properties a node holds at any depth, read from the tree alone.
 *
 * @param {ChildNode | Container} node
 * @return {string[]}
 */
function treeProps(node) {
  if (node.type === 'decl') return [/** @type {Declaration} */ (node).prop];
  return (/** @type {Container} */ (node).nodes ?? []).flatMap(treeProps);
}

/**
 * @param {ChildNode | Container} node
 * @return {string[]}
 */
function selectorsOf(node) {
  return /** @type {Container} */ (node).nodes.map(
    (child) => /** @type {Rule} */ (child).selector
  );
}

test('adopt should move the declarations of the source into the target and its ancestors', () => {
  const { root, state } = setup(
    '@supports (a:b){@media print{a{color:red}}@media print{b{width:1px}}}'
  );
  const [supports] = /** @type {Container} */ (root.nodes);
  const [media, other] = /** @type {Container} */ (supports).nodes;

  adopt(
    state.records,
    blockRecordOf(state.records, /** @type {Container} */ (media)).index,
    blockRecordOf(state.records, /** @type {Container} */ (other)).index
  );
  // The source keeps its emptied block until the pair is joined, so the
  // ancestors are read once the source is removed.
  removeUnchecked(
    state.records,
    blockRecordOf(state.records, /** @type {Container} */ (other)).index
  );
  writeBack(state.records, nodesOf(state.records), state.tokenLists);

  assert.deepEqual(treeProps(media), ['color', 'width']);
  assert.deepEqual(treeProps(supports), ['color', 'width']);
});

test('adopt should leave the source container holding no children', () => {
  const { root, state } = setup(
    '@media print{a{color:red}}@media print{b{width:1px}}'
  );
  const [media, other] = /** @type {Container} */ (root).nodes;
  adopt(
    state.records,
    blockRecordOf(state.records, /** @type {Container} */ (media)).index,
    blockRecordOf(state.records, /** @type {Container} */ (other)).index
  );
  writeBack(state.records, nodesOf(state.records), state.tokenLists);
  assert.deepEqual(/** @type {Container} */ (other).nodes, []);
});

test('removeUnchecked should drop the declarations of the removed node from its ancestors once written back', () => {
  const { root, state } = setup(
    '@supports (a:b){@media print{a{color:red}}@media print{b{width:1px}}}'
  );
  const [supports] = /** @type {Container} */ (root.nodes);
  const [, removed] = /** @type {Container} */ (supports).nodes;

  removeUnchecked(
    state.records,
    blockRecordOf(state.records, /** @type {Container} */ (removed)).index
  );
  writeBack(state.records, nodesOf(state.records), state.tokenLists);

  assert.deepEqual(treeProps(supports), ['color']);
});

test('removeUnchecked should take the node out of the records of its parent at once', () => {
  const { root, state } = setup('a{color:red}b{color:red}');
  const [first, second] = /** @type {Rule[]} */ (root.nodes);
  removeUnchecked(state.records, ruleRecordOf(state.records, first).index);
  assert.deepEqual(
    childNodesOf(
      state.records,
      nodesOf(state.records),
      state.records.root.index
    ),
    [second]
  );
});

test('writeBack should drop the removed nodes from the child list of the parent', () => {
  const { root, state } = setup('a{color:red}b{color:red}c{color:red}');
  removeUnchecked(state.records, ruleRecordOf(state.records, root.first).index);
  writeBack(state.records, nodesOf(state.records), state.tokenLists);
  assert.deepEqual(selectorsOf(root), ['b', 'c']);
});

test('takePlaceOf should place the earlier node where the later one stood', () => {
  const { root, state } = setup('a{color:red}\n\nb{color:blue}');
  const [earlier, later] = /** @type {Rule[]} */ (root.nodes);
  takePlaceOf(
    state.records,
    ruleRecordOf(state.records, earlier).index,
    ruleRecordOf(state.records, later).index
  );
  writeBack(state.records, nodesOf(state.records), state.tokenLists);
  assert.deepEqual(selectorsOf(root), ['a']);
});

test('takePlaceOf should keep the whitespace before the later node', () => {
  const { root, state } = setup('a{color:red}\n\nb{color:blue}');
  const [earlier, later] = /** @type {Rule[]} */ (root.nodes);
  takePlaceOf(
    state.records,
    ruleRecordOf(state.records, earlier).index,
    ruleRecordOf(state.records, later).index
  );
  writeBack(state.records, nodesOf(state.records), state.tokenLists);
  assert.equal(root.toString(), '\n\na{color:red}');
});

test('takePlaceOf should place the earlier node after a removal in the same parent', () => {
  const { root, state } = setup('x{color:red}\na{color:red}\nb{color:red}');
  const [removed, earlier, later] = /** @type {Rule[]} */ (root.nodes);
  removeUnchecked(state.records, ruleRecordOf(state.records, removed).index);
  takePlaceOf(
    state.records,
    ruleRecordOf(state.records, earlier).index,
    ruleRecordOf(state.records, later).index
  );
  writeBack(state.records, nodesOf(state.records), state.tokenLists);
  assert.deepEqual(selectorsOf(root), ['a']);
});

test('takePlaceOf should hand the leading whitespace of a removed first root child to the next child', () => {
  const { root, state } = setup('x{color:red}\na{color:red}\nb{color:red}');
  const [removed, earlier, later] = /** @type {Rule[]} */ (root.nodes);
  removeUnchecked(state.records, ruleRecordOf(state.records, removed).index);
  takePlaceOf(
    state.records,
    ruleRecordOf(state.records, earlier).index,
    ruleRecordOf(state.records, later).index
  );
  writeBack(state.records, nodesOf(state.records), state.tokenLists);
  assert.equal(root.toString(), '\na{color:red}');
});

test('appendToDeclarations should move the declarations of the incoming rule into the receiving rule', () => {
  const { root, state } = setup('@media print{a{color:red}b{width:1px}}');
  const [media] = /** @type {Container} */ (root).nodes;
  const [receiving, incoming] = /** @type {Rule[]} */ (
    /** @type {Container} */ (media).nodes
  );
  appendToDeclarations(
    state,
    ruleRecordOf(state.records, receiving).index,
    ruleRecordOf(state.records, incoming).index
  );
  assert.deepEqual(treeProps(media), ['color', 'width']);
});

test('removeDeclarations should keep the declarations that are not removed', () => {
  const { root, state } = setup('a{color:red;width:1px}');
  const rule = /** @type {Rule} */ (root.first);
  const record = ruleRecordOf(state.records, rule);
  removeDeclarations(
    state.records,
    record.index,
    claimAt(state.records, record, [0])
  );
  writeBack(state.records, nodesOf(state.records), state.tokenLists);
  assert.deepEqual(treeProps(rule), ['width']);
});

test('removeRules should keep the rules it does not remove', () => {
  const { root, state } = setup('a{color:red}b{color:red}c{color:red}');
  const [, removed] = /** @type {Rule[]} */ (root.nodes);
  removeRules(state, new Set([ruleRecordOf(state.records, removed).index]));
  writeBack(state.records, nodesOf(state.records), state.tokenLists);
  assert.deepEqual(selectorsOf(root), ['a', 'c']);
});

test('removeRules should give the rule after a removed first root child the leading whitespace', () => {
  const { root, state } = setup('a{color:red}\nb{color:red}');
  const [removed] = /** @type {Rule[]} */ (root.nodes);
  removeRules(state, new Set([ruleRecordOf(state.records, removed).index]));
  writeBack(state.records, nodesOf(state.records), state.tokenLists);
  assert.equal(root.toString(), 'b{color:red}');
});

test('replaceChildren should move a child to the container given for it', () => {
  const { root } = setup(
    '@media print{a{color:red}}@media print{b{width:1px}}'
  );
  const [media1, media2] = /** @type {Container[]} */ (root.nodes);
  const moved = /** @type {ChildNode} */ (media2.first);
  replaceChildren([
    { container: media2, children: [] },
    { container: media1, children: [media1.first, moved] },
  ]);
  assert.equal(moved.parent, media1);
});

test('replaceChildren should leave the container that gave up a child empty', () => {
  const { root } = setup(
    '@media print{a{color:red}}@media print{b{width:1px}}'
  );
  const [media1, media2] = /** @type {Container[]} */ (root.nodes);
  const moved = /** @type {ChildNode} */ (media2.first);
  replaceChildren([
    { container: media2, children: [] },
    { container: media1, children: [media1.first, moved] },
  ]);
  assert.deepEqual(media2.nodes, []);
});

test('replaceChildren should keep the whitespace before a rule moved into another container', () => {
  const { root } = setup(
    '@media print{a{color:red}}\n\n@media print{\n  b{width:1px}\n}'
  );
  const [media1, media2] = /** @type {Container[]} */ (root.nodes);
  const moved = /** @type {ChildNode} */ (media2.first);
  replaceChildren([
    { container: media2, children: [] },
    { container: media1, children: [media1.first, moved] },
  ]);
  assert.equal(
    root.toString(),
    '@media print{a{color:red}\n  b{width:1px}}\n\n@media print{\n}'
  );
});

test('replaceChildren should move the declarations of a rebuilt container into its ancestors', () => {
  const { root } = setup(
    '@supports (a:b){@media print{a{color:red}}@media print{b{width:1px}}}'
  );
  const [supports] = /** @type {Container} */ (root.nodes);
  const [media1, media2] = /** @type {Container[]} */ (supports.nodes);
  const moved = /** @type {ChildNode} */ (media2.first);
  replaceChildren([
    { container: media2, children: [] },
    { container: media1, children: [media1.first, moved] },
  ]);
  assert.deepEqual(treeProps(supports), ['color', 'width']);
});

test('removeDeclarations should drop the removed declarations from the rule and its ancestors', () => {
  const { root, state } = setup('@media print{a{color:red;width:1px}}');
  const [media] = /** @type {Container} */ (root).nodes;
  const rule = /** @type {Rule} */ (/** @type {Container} */ (media).first);

  const record = ruleRecordOf(state.records, rule);

  removeDeclarations(
    state.records,
    record.index,
    claimAt(state.records, record, [0])
  );
  writeBack(state.records, nodesOf(state.records), state.tokenLists);

  assert.deepEqual(treeProps(media), ['width']);
});

test('removeRules should drop the declarations of the removed rules from the parent', () => {
  const { root, state } = setup('@media print{a{color:red}b{width:1px}}');
  const [media] = /** @type {Container} */ (root).nodes;
  const [removed] = /** @type {Rule[]} */ (
    /** @type {Container} */ (media).nodes
  );

  removeRules(state, new Set([ruleRecordOf(state.records, removed).index]));
  writeBack(state.records, nodesOf(state.records), state.tokenLists);

  assert.deepEqual(treeProps(media), ['width']);
});

test('appendToDeclarations should see each declaration it appended, so a repeat of it is dropped', () => {
  // The second width repeats the first one appended, the last declaration that
  // sets width, so it is redundant and drops out.
  const { root, state } = setup(
    '@media print{a{color:red}b{width:1px;width:1px}}'
  );
  const [media] = /** @type {Container} */ (root).nodes;
  const [receiving, incoming] = /** @type {Rule[]} */ (
    /** @type {Container} */ (media).nodes
  );
  appendToDeclarations(
    state,
    ruleRecordOf(state.records, receiving).index,
    ruleRecordOf(state.records, incoming).index
  );
  assert.deepEqual(
    declarationsOf(
      state.records,
      ruleRecordOf(state.records, receiving).index
    ).map((declaration) => declaration.prop),
    ['color', 'width']
  );
});

// A comment leads each incoming declaration, so the receiving rule gains one
// before its first read, and every later append must keep the cached list.
test('appendToDeclarations should walk the chain of the receiving rule once, however many declarations it redeclares', () => {
  const size = 100;
  /**
   * @param {number} value
   * @param {string} prefix
   */
  const declarations = (value, prefix) =>
    Array.from({ length: size }, (_, i) => `${prefix}--c${i}:${value}`).join(
      ';'
    );
  const { root, state } = setup(
    `a{${declarations(0, '')}}b{${declarations(1, '/*c*/')}}`
  );
  const [receiving, incoming] = /** @type {Rule[]} */ (root.nodes);
  appendToDeclarations(
    state,
    ruleRecordOf(state.records, receiving).index,
    ruleRecordOf(state.records, incoming).index
  );
  assert.deepEqual(state.records.declarations.rebuilds, {
    keys: { rebuilds: 0, walked: 0 },
    receiving: { rebuilds: 1, walked: size + 1 },
    writes: { rebuilds: 1, walked: size },
  });
});

test('removing the last nested entry of a rule leaves the rule plain', () => {
  const { root, state } = setup('a{color:red;b{top:0}left:0}');
  const parent = /** @type {Rule} */ (root.first);
  const record = ruleRecordOf(state.records, parent);

  removeUnchecked(
    state.records,
    ruleRecordOf(state.records, /** @type {Rule} */ (parent.nodes[1])).index
  );

  assert.equal(record.context, -1);
});

for (const [place, position] of /** @type {const} */ ([
  ['before', 2],
  ['after', 0],
])) {
  test(`removing a nested entry keeps the context of a rule that nests another ${place} it`, () => {
    const { root, state } = setup('a{b{top:0}color:red;c{top:0}}');
    const parent = /** @type {Rule} */ (root.first);
    const record = ruleRecordOf(state.records, parent);
    const { context } = record;

    removeUnchecked(
      state.records,
      ruleRecordOf(state.records, /** @type {Rule} */ (parent.nodes[position]))
        .index
    );

    assert.equal(record.context, context);
  });
}
