import type { CSSToken } from '@csstools/css-tokenizer';
/**
 * Whether a name that replaces a token needs a space before it.
 *
 * @param {CSSToken | undefined} previous the token the name would touch
 * @return {boolean}
 */
export declare function joinsNameAfter(previous: CSSToken | undefined): boolean;
/**
 * Whether a name that replaces a token needs a space after it.
 *
 * @param {CSSToken | undefined} next the token the name would touch
 * @return {boolean}
 */
export declare function joinsNameBefore(next: CSSToken | undefined): boolean;
//# sourceMappingURL=touchingTokens.d.ts.map