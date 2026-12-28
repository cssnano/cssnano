export type CSSToken = import('@csstools/css-tokenizer').CSSToken;
/** @typedef {import('@csstools/css-tokenizer').CSSToken} CSSToken */
/**
 * The comment text without its delimiters. An unclosed comment has no
 * trailing delimiter, so only the leading one is stripped.
 *
 * @param {string} raw
 * @return {string}
 */
export declare function commentContents(raw: string): string;
/**
 * Whether two tokens written side by side would be read as anything but
 * themselves.
 *
 * @param {CSSToken} before
 * @param {CSSToken} after
 * @param {{unicodeRangesAllowed?: boolean}=} mode how the text is tokenized
 * @return {boolean}
 */
export declare function joinsIntoDifferentTokens(before: CSSToken, after: CSSToken, mode?: {
    unicodeRangesAllowed?: boolean;
} | undefined): boolean;
//# sourceMappingURL=tokenUtils.d.ts.map