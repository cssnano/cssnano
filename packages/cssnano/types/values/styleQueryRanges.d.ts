import type { CSSToken } from '@csstools/css-tokenizer';
/**
 * @param {CSSToken} token
 * @returns {boolean} whether the token opens a `style()` query
 */
export declare function opensStyleQuery(token: CSSToken): boolean;
/**
 * The token ranges of the `style()` queries in a container prelude or a value,
 * as [start, end) indexes. A style query matches a custom property as written.
 *
 * @param {readonly CSSToken[]} list
 * @returns {[number, number][]}
 */
export declare function styleQueryRanges(list: readonly CSSToken[]): [number, number][];
//# sourceMappingURL=styleQueryRanges.d.ts.map