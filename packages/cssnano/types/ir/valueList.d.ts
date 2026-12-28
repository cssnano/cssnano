import type { TokenLists, TokenListId } from './tokenLists.js';
import type { ValueIds } from './valueIds.js';
import type { Declaration } from 'postcss';
import type { TokenizeMode } from '../values/valueBuffer.js';
export type ValueTables = {
    tokenLists: TokenLists;
    valueIds: ValueIds;
};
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
export declare function valueListOf(node: Declaration, tables: ValueTables, mode: TokenizeMode | undefined, written: TokenListId | -1): TokenListId;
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
export declare function writtenValueListOf(node: Declaration, tables: ValueTables, mode: TokenizeMode | undefined, written: string): TokenListId | -1;
//# sourceMappingURL=valueList.d.ts.map