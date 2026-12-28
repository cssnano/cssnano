export type CSSToken = import('@csstools/css-tokenizer').CSSToken;
export type Tokens = readonly CSSToken[];
export type CanRemove = (comment: string) => boolean | undefined;
import type { TokenizeMode } from '../../values/valueBuffer.js';
/**
 * Reconstruct a text without the comments that go. A gap that loses a comment
 * becomes its first whitespace, or the separator its neighbours need. All else
 * passes through byte-exact.
 *
 * @param {Tokens} tokens the tokens of the text, as written
 * @param {CanRemove} canRemove
 * @param {boolean=} spaceSeparates whether whitespace between two components of the text cannot change its meaning
 * @param {TokenizeMode=} mode how the text is tokenized
 * @return {string}
 */
export declare function replaceComments(tokens: Tokens, canRemove: CanRemove, spaceSeparates?: boolean | undefined, mode?: TokenizeMode | undefined): string;
/**
 * Text that a browser compares keeps its comments, except an unclosed one at
 * its end, which would take in everything written after the text. Only another
 * plugin can put one there.
 *
 * @param {Tokens} tokens the tokens of the text, as written
 * @param {CanRemove} canRemove
 * @return {string | undefined} the text without that comment, or undefined when it has none to remove
 */
export declare function withoutUnclosedComment(tokens: Tokens, canRemove: CanRemove): string | undefined;
//# sourceMappingURL=replaceComments.d.ts.map