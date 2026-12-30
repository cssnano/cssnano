import type { CSSToken } from '@csstools/css-tokenizer';
import type { ChildNode } from 'postcss';
/** Not an `@import` or `@namespace`, or one that every browser applies. */
export declare const APPLIES = 0;
/** An `@import` or `@namespace` that every browser ignores. */
export declare const IGNORED = 1;
/** An `@import` or `@namespace` that a browser may apply or ignore. */
export declare const UNCERTAIN = 2;
/**
 * Reads the top-level nodes of a style sheet in order, and judges each
 * `@import` and `@namespace` by the nodes before it.
 */
export declare class ImportPlacement {
    #private;
    /** Whether a later `@import` is ignored in every browser. */
    importIgnored: boolean;
    /** Whether a later `@namespace` is ignored in every browser. */
    namespaceIgnored: boolean;
    /**
     * @param {ChildNode} node the next top-level node
     * @param {readonly CSSToken[]} head the tokens of its selector or prelude
     * @param {boolean} block whether it has a block
     * @return {typeof APPLIES | typeof IGNORED | typeof UNCERTAIN}
     */
    read(node: ChildNode, head: readonly CSSToken[], block: boolean): typeof APPLIES | typeof IGNORED | typeof UNCERTAIN;
}
//# sourceMappingURL=importPlacement.d.ts.map