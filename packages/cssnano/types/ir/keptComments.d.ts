import type { TokenLists, TokenListId } from './tokenLists.js';
/** @import {CSSToken} from '@csstools/css-tokenizer' */
/** @import {TokenLists, TokenListId} from './tokenLists.js' */
/**
 * Whether a style query or a script can compare the value of a property as
 * text: that of a custom property, or a descriptor that can give one its value.
 *
 * @param {string} name a property name key
 * @returns {boolean}
 */
export declare function isCustomValueName(name: string): boolean;
/**
 * Whether a browser compares a value as text, comments included.
 *
 * @param {TokenLists} tokenLists
 * @param {TokenListId} list the id of the value
 * @param {string} prop the property as written
 * @returns {boolean}
 */
export declare function isKeptText(tokenLists: TokenLists, list: TokenListId, prop: string): boolean;
/**
 * @param {string} raw the text of a comment token
 * @returns {boolean} whether the comment runs to the end of its text
 */
export declare function isUnclosedComment(raw: string): boolean;
/**
 * @param {TokenLists} tokenLists
 * @param {TokenListId} list the id of a value
 * @param {string} prop the property as written
 * @returns {boolean} whether the value holds a comment that must stay
 */
export declare function holdsStayingComment(tokenLists: TokenLists, list: TokenListId, prop: string): boolean;
/**
 * A comment ends a hex escape before it, so the value without the comment can
 * read differently: the whitespace after it goes to the escape.
 *
 * @param {TokenLists} tokenLists
 * @param {TokenListId} list the id of a value
 * @returns {boolean} whether a comment of the value directly follows an open hex escape
 */
export declare function holdsCommentAfterHexEscape(tokenLists: TokenLists, list: TokenListId): boolean;
/**
 * A comment that must stay, or one that ends a hex escape, keeps a value as the
 * author wrote it.
 *
 * @param {TokenLists} tokenLists
 * @param {TokenListId} list the id of a value
 * @param {string} prop the property as written
 * @returns {boolean} whether the value is kept as written
 */
export declare function isKeptAsWritten(tokenLists: TokenLists, list: TokenListId, prop: string): boolean;
/**
 * Whether a rewrite of a value holds the comments of the original that must
 * stay, in the same order.
 *
 * @param {TokenLists} tokenLists
 * @param {TokenListId} original the id of the value before the rewrite
 * @param {TokenListId} rewritten the id of the value after it
 * @param {string} prop the property as written
 * @returns {boolean}
 */
export declare function keepsStayingComments(tokenLists: TokenLists, original: TokenListId, rewritten: TokenListId, prop: string): boolean;
//# sourceMappingURL=keptComments.d.ts.map