import type { BlockRecords } from '../ir/blockRecords.js';
import type { TokenListId, TokenLists } from '../ir/tokenLists.js';
export type StyleQueries = {
    lists: Set<TokenListId>;
    properties: Set<string>;
};
/**
 * Finds the style queries of a stylesheet, in `@container` preludes and in
 * `if()`. A query compares an unregistered custom property token by token, so
 * a shorter spelling on one side would change what it matches. A query of a
 * property declared elsewhere is left out, since minifying that declaration on
 * its own shortens it the same way.
 *
 * @param {BlockRecords} records the records as built
 * @param {TokenLists} tokenLists the lists of the build, which hold every prelude and value
 * @param {StyleQueries} queries takes the queries
 * @return {void}
 */
export declare function findStyleQueries(records: BlockRecords, tokenLists: TokenLists, queries: StyleQueries): void;
//# sourceMappingURL=styleQueries.d.ts.map