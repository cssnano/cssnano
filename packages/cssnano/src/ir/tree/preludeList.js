import { sourceParams } from '../../utils/sourceText.js';

/** @import {AtRule} from 'postcss' */
/** @import {RunContext} from '../../run/runContext.js' */
/** @import {TokenListId} from '../tokenLists.js' */

/**
 * The id of an at-rule's prelude: the list of its params, interned in the run,
 * so equal preludes share an id. A prelude with text that a style query
 * compares is kept as written. The separator's escaped space, when there is
 * one, is the prelude's last character, as the grammar reads it.
 *
 * @param {AtRule} node
 * @param {RunContext} context
 * @param {string} space the escaped space, or ''
 * @param {TokenListId | -1} written the list of the params as written, from writtenPreludeOf
 * @return {TokenListId}
 */
export function preludeIdOf(node, context, space, written) {
  if (written !== -1 && context.tokenLists.holdsQueriedText(written)) {
    return written;
  }
  // A node a plugin created may have no params, which its prelude spells as none.
  const params = node.params ?? '';
  return context.valueIds.idOf(
    context.tokenLists,
    undefined,
    space === '' ? params : params + space
  );
}

/**
 * The list of an at-rule's params as written, when PostCSS cleaned them of
 * anything; -1 otherwise.
 *
 * @param {AtRule} node
 * @param {RunContext} context
 * @param {string} space the escaped space, or ''
 * @return {TokenListId | -1}
 */
export function writtenPreludeOf(node, context, space) {
  const params = node.params ?? '';
  const written = sourceParams(node) ?? '';
  if (written === params) return -1;
  return context.valueIds.idOf(
    context.tokenLists,
    undefined,
    space === '' ? written : written + space
  );
}
