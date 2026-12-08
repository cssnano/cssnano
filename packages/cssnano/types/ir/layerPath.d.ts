import type { CSSToken } from '@csstools/css-tokenizer';
/** @import {CSSToken} from '@csstools/css-tokenizer' */
export declare const LAYER_NONE = -1;
export declare const LAYER_UNKNOWN = -2;
/**
 * The layers of one stylesheet, interned so that each layer has one id. A
 * named layer is the child of its enclosing layer with its name, so `a.b`
 * and `a` then `b` inside it are the same layer. Each anonymous block is a
 * layer of its own.
 */
export declare class LayerPaths {
    #private;
    /**
     * @param {number} parent the id of the enclosing layer, LAYER_NONE at the top
     * @param {readonly CSSToken[]} prelude the tokens after `@layer`
     * @return {number} the id of the named layer, or LAYER_UNKNOWN when the name
     * is not a plain path
     */
    named(parent: number, prelude: readonly CSSToken[]): number;
    /**
     * @param {number} parent the id of the enclosing layer
     * @return {number} a new id for an anonymous layer inside `parent`, or
     * LAYER_UNKNOWN when `parent` is unknown
     */
    anonymous(parent: number): number;
}
//# sourceMappingURL=layerPath.d.ts.map