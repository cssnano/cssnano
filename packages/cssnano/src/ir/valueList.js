import {
  holdsCommentAfterHexEscape,
  holdsStayingComment,
} from './keptComments.js';

/** @import {TokenLists, TokenListId} from './tokenLists.js' */
/** @import {ValueIds} from './valueIds.js' */
/** @import {Declaration} from 'postcss' */
/** @import {TokenizeMode} from '../values/valueBuffer.js' */

/**
 * The tables a declaration's value is interned in: its token lists and value
 * ids.
 *
 * @typedef {{ tokenLists: TokenLists, valueIds: ValueIds }} ValueTables
 */

/**
 * The id of the value a declaration's record holds. A value with a comment that
 * must stay, or one that ends a hex escape, is kept as written; any other is the
 * cleaned `value`, which PostCSS gives. The id interns the text, so a value new to the run is tokenized once,
 * in its property's mode.
 *
 * @param {Declaration} node
 * @param {ValueTables} tables
 * @param {TokenizeMode | undefined} mode the tokenizer mode of the property
 * @param {TokenListId | -1} written the list of the value as written, from writtenValueListOf
 * @return {TokenListId}
 */
export function valueListOf(node, tables, mode, written) {
  const { tokenLists, valueIds } = tables;
  return written !== -1 &&
    (holdsStayingComment(tokenLists, written, node.prop) ||
      holdsCommentAfterHexEscape(tokenLists, written))
    ? written
    : valueIds.idOf(tokenLists, mode, node.value);
}

/**
 * The list of a declaration's value as written, when PostCSS cleaned its value
 * of anything; -1 otherwise.
 *
 * @param {Declaration} node
 * @param {ValueTables} tables
 * @param {TokenizeMode | undefined} mode the tokenizer mode of the property
 * @param {string} written the value as written, which the caller reads once
 * @return {TokenListId | -1}
 */
export function writtenValueListOf(node, tables, mode, written) {
  if (written === node.value) return -1;
  const { tokenLists, valueIds } = tables;
  return valueIds.idOf(tokenLists, mode, written);
}
