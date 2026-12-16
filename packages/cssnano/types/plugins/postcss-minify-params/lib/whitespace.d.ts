import cssnanoUtils from '#utils';
import type { TokenEdit } from '../../../values/valueBuffer.js';
export type Tokens = Exclude<ReturnType<typeof cssnanoUtils.balancedTokens>, undefined>['tokens'];
export type Ancestry = {
    /**
     * the nearest opening token around each token
     */
    parents: (number | undefined)[];
    /**
     * the nearest enclosing function token
     */
    functions: (number | undefined)[];
    /**
     * whether every enclosing token is a `(` group
     */
    plainGroups: boolean[];
    /**
     * whether a `selector()` function encloses each token, at any depth
     */
    selectors: boolean[];
    /**
     * whether a `[` attribute selector encloses each token, at any depth
     */
    attributes: boolean[];
};
/**
 * @param {ReturnType<typeof cssnanoUtils.balancedTokens>} structure
 * @return {Ancestry}
 */
export declare function parentIndexes(structure: ReturnType<typeof cssnanoUtils.balancedTokens>): Ancestry;
/** @param {Exclude<ReturnType<typeof cssnanoUtils.balancedTokens>, undefined>} structure @param {Ancestry} ancestry @param {TokenEdit[]} changes @return {void} */
export declare function minifyWhitespace(structure: Exclude<ReturnType<typeof cssnanoUtils.balancedTokens>, undefined>, ancestry: Ancestry, changes: TokenEdit[]): void;
/** @param {boolean} supports @param {Exclude<ReturnType<typeof cssnanoUtils.balancedTokens>, undefined>} structure @param {Ancestry} ancestry @param {TokenEdit[]} changes @return {void} */
export declare function minifyAspectRatios(supports: boolean, structure: Exclude<ReturnType<typeof cssnanoUtils.balancedTokens>, undefined>, ancestry: Ancestry, changes: TokenEdit[]): void;
//# sourceMappingURL=whitespace.d.ts.map