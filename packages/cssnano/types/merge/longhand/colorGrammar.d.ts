import type { CSSToken } from '@csstools/css-tokenizer';
export type ColorSyntax = {
    /**
     * the position of the component that takes an angle
     */
    hue?: number;
    /**
     * whether commas may separate the components
     */
    commas?: boolean;
    /**
     * whether a color space precedes them
     */
    colorSpace?: boolean;
};
/**
 * Whether a component is one color function whose syntax is recognized. A
 * browser drops a whole shorthand that holds an invalid color, so anything
 * else fails closed, including relative colors and `color-mix()`.
 *
 * Color functions have no prefixed spellings, so the name is compared as
 * written: `-webkit-rgb()` is none.
 *
 * @param {readonly CSSToken[] | undefined} tokens
 * @param {number} start
 * @param {number} end
 * @return {boolean}
 */
export declare function isColorFunction(tokens: readonly CSSToken[] | undefined, start: number, end: number): boolean;
//# sourceMappingURL=colorGrammar.d.ts.map