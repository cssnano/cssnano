import type { BlockDeclarations, DeclarationItem } from '../blockDeclarations.js';
/** @import {BlockDeclarations, DeclarationItem} from '../blockDeclarations.js'; */
/**
 * The declaration with `initial` spelled as the values it stands for.
 *
 * @param {DeclarationItem} declaration
 * @return {DeclarationItem}
 */
export declare function withInitialValues(declaration: DeclarationItem): DeclarationItem;
/**
 * A CSS-wide keyword stops the merge, except `initial` beside other values:
 * it stands for known ones, where every target supports it.
 *
 * @param {BlockDeclarations} list
 * @param {number[]} decls
 * @param {ReadonlySet<string>} features the features every target supports
 * @return {boolean}
 */
export declare function canReadKeywords(list: BlockDeclarations, decls: number[], features: ReadonlySet<string>): boolean;
//# sourceMappingURL=borderInitial.d.ts.map