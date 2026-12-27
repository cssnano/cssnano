import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import postcss from 'postcss';
import { createRunContext } from '../../src/run/runContext.js';
import { runDriver } from '../../src/run/runDriver.js';
import {
  discardEmptyRecords,
  removeAndDiscardEmptiedRecords,
} from '../../src/plugins/postcss-discard-empty/discardRecords.js';
import { DECLARATION, RULE } from '../../src/ir/blockRecord.js';

/**
 * Builds `css` under checks, with its run state.
 *
 * @param {string} css
 */
function buildOf(css) {
  const root = postcss.parse(css);
  const context = createRunContext(true);
  const state = runDriver.build(root, context);
  return { root, context, state };
}

/**
 * Ends the run and returns the stylesheet text and the messages it pushed.
 *
 * @param {{root: import('postcss').Root, state: import('../../src/run/runDriver.js').RunState}} built
 */
function endOf({ root, state }) {
  const result = /** @type {import('postcss').Result} */ (
    /** @type {unknown} */ ({ messages: [] })
  );
  runDriver.end(state, { browsers: [], folded: false, result });
  return { css: root.toString(), messages: result.messages };
}

describe('the discard over the records', () => {
  test('the visit of a kept entry runs after the entry children, in post-order', () => {
    const built = buildOf('a{b:c}');
    const { state, context } = built;
    /** @type {number[]} */
    const seen = [];
    discardEmptyRecords(state.records, context, {
      enter() {},
      visit: (index) => seen.push(index),
    });
    assert.deepEqual(
      seen.map((index) => state.records.entry(index).kind),
      [DECLARATION, RULE]
    );
  });

  test('a rule whose only nested rule is empty matches the tree at the end of the run', () => {
    // The end of a run under checks throws when a record differs from the tree.
    const built = buildOf('.a{top:0;.b{}left:0}');
    discardEmptyRecords(built.state.records, built.context);
    assert.equal(endOf(built).css, '.a{top:0;left:0}');
  });
});

describe('removing an entry on the records', () => {
  test('a removal stops at the first ancestor that keeps a child', () => {
    const built = buildOf('@media print{@supports (top:0){@keyframes a{}}b{}}');
    const keyframes = /** @type {import('postcss').AtRule} */ (
      /** @type {import('postcss').AtRule} */ (
        /** @type {import('postcss').AtRule} */ (built.root.first).first
      ).first
    );
    removeAndDiscardEmptiedRecords(
      built.state.records,
      built.context,
      built.state.nodes.indexOf(keyframes)
    );
    assert.equal(endOf(built).css, '@media print{b{}}');
  });

  test('a removal that empties a rule removes the rule too, and reports the rule', () => {
    const built = buildOf('a{b:c}d{e:f}');
    const decl = /** @type {import('postcss').Declaration} */ (
      built.root.first?.first
    );
    const index = built.state.nodes.indexOf(decl);
    removeAndDiscardEmptiedRecords(built.state.records, built.context, index);
    const { css, messages } = endOf(built);
    assert.equal(css, 'd{e:f}');
    assert.deepEqual(
      messages.map((message) => message.node.selector),
      ['a']
    );
  });

  test('a removal that empties a named layer leaves the layer, since it may fix an order', () => {
    const built = buildOf('@layer x{a{b:c}}');
    const decl = /** @type {import('postcss').Declaration} */ (
      /** @type {import('postcss').AtRule} */ (built.root.first).first?.first
    );
    const index = built.state.nodes.indexOf(decl);
    removeAndDiscardEmptiedRecords(built.state.records, built.context, index);
    assert.equal(endOf(built).css, '@layer x{}');
  });

  test('a removal that empties a media query removes the query with its rule, reporting both', () => {
    const built = buildOf('@media x{a{b:c}}');
    const decl = /** @type {import('postcss').Declaration} */ (
      /** @type {import('postcss').AtRule} */ (built.root.first).first?.first
    );
    const index = built.state.nodes.indexOf(decl);
    removeAndDiscardEmptiedRecords(built.state.records, built.context, index);
    const { css, messages } = endOf(built);
    assert.equal(css, '');
    assert.deepEqual(
      messages.map((message) => message.node.type),
      ['rule', 'atrule']
    );
  });
});
