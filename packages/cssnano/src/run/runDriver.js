import { buildRecords } from '../ir/tree/buildRecords.js';
import {
  childNodesOf,
  replaceChildren,
  writeBack,
} from '../ir/tree/writeBack.js';
import { assertRecordsMatchTree } from '../ir/tree/treeMatch.js';
import { createChildNodes, nodeOf } from '../ir/tree/nodeTable.js';
import { AT_RULE_BLOCK, RULE } from '../ir/blockRecord.js';

/** @import {Result, Root} from 'postcss' */
/** @import {BlockRecords} from '../ir/blockRecords.js' */
/** @import {NodeTable} from '../ir/tree/nodeTable.js' */
/** @import {RunContext} from './runContext.js' */

/**
 * A run between its build and its end: the records, their nodes, the run's
 * context, and what the build learned about ignored at-rules, as
 * `buildRecords` returns it.
 *
 * @typedef {{records: BlockRecords, nodes: NodeTable, context: RunContext, misplaced?: ReadonlySet<import('../ir/blockRecord.js').ArenaIndex>, uncertain?: import('postcss').AtRule}} RunState
 */

/**
 * Builds the records of a stylesheet from its tree.
 *
 * @param {Root} css
 * @param {RunContext} context
 * @return {RunState}
 */
function build(css, context) {
  return { ...buildRecords(css, context), context };
}

/**
 * Ends a run: writes the records back, checks them against the tree, and gives
 * the result its messages in the order they were appended: warnings through
 * `warn`, the rest pushed to `messages`.
 *
 * @param {RunState} state
 * @param {{browsers: readonly string[], folded: boolean, normalizeNames: boolean, result?: Result}} end
 *   the browser targets, whether the run folded the summaries, whether at-rule names are
 *   lowercased, and the result
 *   whose messages the run pushes to; a run whose transforms append none has no result to give
 * @return {void}
 */
function end(state, { browsers, folded, normalizeNames, result }) {
  const { records, nodes, context } = state;
  // A message's entry may be one the transforms made, which has no node yet.
  for (const { index } of context.messages) {
    if (nodeOf(nodes, index) === undefined) {
      createChildNodes(
        records,
        nodes,
        records.links.parentOf(index),
        context.tokenLists
      );
    }
  }
  writeBack(records, nodes, context.tokenLists, normalizeNames);
  assertRecordsMatchTree(records, nodes, context.tokenLists, browsers, folded);
  // A removed container's node still holds the children it held, which the
  // records dropped; its children follow the records.
  for (const { index, type } of context.messages) {
    const { kind } = records.entry(index);
    if (type === 'removal' && (kind === RULE || kind === AT_RULE_BLOCK)) {
      replaceChildren([
        {
          container: /** @type {import('postcss').Container} */ (
            nodeOf(nodes, index)
          ),
          children: childNodesOf(records, nodes, index),
        },
      ]);
    }
  }
  for (const { index, type, plugin, text } of context.messages) {
    const node = nodeOf(nodes, index);
    if (text === undefined) {
      result?.messages.push({ type, plugin, node });
    } else {
      result?.warn(text, { node, plugin });
    }
  }
}

/**
 * The build and the end of a run, as the host calls them around the transforms.
 * An object, so a test can count the calls.
 */
export const runDriver = { build, end };
