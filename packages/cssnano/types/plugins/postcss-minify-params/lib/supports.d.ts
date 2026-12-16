import type { BalancedTokens } from './transform.js';
import type { TokenEdit } from '../../../values/valueBuffer.js';
export type Level = {
    open: number;
    parent?: Level;
    /**
     * the `and`, `or` or `not` that applies here
     */
    operator?: string;
    /**
     * whether the last operator has its operand
     */
    complete: boolean;
    /**
     * whether the content is a supports condition
     */
    valid: boolean;
};
/**
 * Drops the parentheses in an `@supports` prelude around a single operand, a
 * whole condition, or a chain inside a chain of the same operator. Content
 * that is not a valid condition is left as written.
 *
 * @param {BalancedTokens} structure
 * @param {TokenEdit[]} changes
 * @return {void}
 */
export declare function dropRedundantSupportsParens(structure: BalancedTokens, changes: TokenEdit[]): void;
//# sourceMappingURL=supports.d.ts.map