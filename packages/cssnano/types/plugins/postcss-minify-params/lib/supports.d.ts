import cssnanoUtils from '#utils';
import type { TokenEdit } from '../../../values/valueBuffer.js';
import type { Ancestry } from './whitespace.js';
export type Structure = Exclude<ReturnType<typeof cssnanoUtils.balancedTokens>, undefined>;
export type Tokens = Structure['tokens'];
/**
 * Drops parentheses in an `@supports` prelude that the grammar does not
 * need: around a single nested group, around a chain joined by the same
 * operator as the chain it sits in, and around a whole condition. A group
 * after `not` keeps its parentheses when its content is a chain, because
 * `not (a) or (b)` is not a valid condition, and a feature such as
 * `(display: grid)` always keeps its own.
 *
 * @param {Structure} structure
 * @param {Ancestry} ancestry
 * @param {TokenEdit[]} changes
 * @return {void}
 */
export declare function dropRedundantSupportsParens(structure: Structure, ancestry: Ancestry, changes: TokenEdit[]): void;
//# sourceMappingURL=supports.d.ts.map