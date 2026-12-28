import type { AtRule } from 'postcss';
import type { RunContext } from '../../run/runContext.js';
import type { TokenListId } from '../tokenLists.js';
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
export declare function preludeIdOf(node: AtRule, context: RunContext, space: string, written: TokenListId | -1): TokenListId;
/**
 * The list of an at-rule's params as written, when PostCSS cleaned them of
 * anything; -1 otherwise.
 *
 * @param {AtRule} node
 * @param {RunContext} context
 * @param {string} space the escaped space, or ''
 * @return {TokenListId | -1}
 */
export declare function writtenPreludeOf(node: AtRule, context: RunContext, space: string): TokenListId | -1;
//# sourceMappingURL=preludeList.d.ts.map