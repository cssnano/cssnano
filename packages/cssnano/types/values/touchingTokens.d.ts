import type { CSSToken } from '@csstools/css-tokenizer';
/**
 * Whether two tokens written together read back differently. A lone `\` is not
 * covered: a space cannot keep it apart.
 *
 * @param {CSSToken} left
 * @param {CSSToken} right
 * @return {boolean}
 */
export declare function tokensJoin(left: CSSToken, right: CSSToken): boolean;
/**
 * Whether a token ends in a hex escape that would take in a following space.
 *
 * @param {CSSToken} token
 * @return {boolean}
 */
export declare function endsInHexEscape(token: CSSToken): boolean;
//# sourceMappingURL=touchingTokens.d.ts.map