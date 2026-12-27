import type { CSSToken } from '@csstools/css-tokenizer';
export type TokenListId = number & {
    readonly brand: unique symbol;
};
/**
 * The token lists of one run, each at its index. A selector's id is the index
 * of the list that spells it, so a list is found by its id. Lists are only
 * appended: a list, or a token in one, is never edited once pushed, since many
 * rules share it.
 */
export declare class TokenLists {
    #private;
    /** @return {number} the number of lists pushed so far */
    get length(): number;
    /**
     * @param {readonly CSSToken[]} tokens the tokens of one selector item
     * @return {TokenListId} the index of the list
     */
    push(tokens: readonly CSSToken[]): TokenListId;
    /**
     * @param {TokenListId} index an index that `push` returned
     * @return {number} the length of the text the list spells
     */
    textLength(index: TokenListId): number;
    /**
     * @param {TokenListId} index an index that `push` returned
     * @return {boolean} whether the text the list spells holds `/*`
     */
    holdsCommentStart(index: TokenListId): boolean;
    /**
     * @param {TokenListId} index an index that `push` returned
     * @return {boolean} whether the list holds text that a style query compares
     */
    holdsQueriedText(index: TokenListId): boolean;
    /**
     * @param {TokenListId} index an index that `push` returned
     * @return {boolean} whether the list may give the `revert-rule` keyword
     */
    mayHoldRevertRule(index: TokenListId): boolean;
    /** @return {boolean} whether any list pushed so far may give `revert-rule` */
    get anyMayHoldRevertRule(): boolean;
    /**
     * @param {TokenListId} index an index that `push` returned
     * @return {readonly CSSToken[]}
     */
    get(index: TokenListId): readonly CSSToken[];
}
//# sourceMappingURL=tokenLists.d.ts.map