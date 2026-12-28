import type { CSSToken } from '@csstools/css-tokenizer';
/**
 * Whether a component is one color function that colordx can parse. A browser
 * drops a whole shorthand that holds an invalid color, so any other notation
 * fails closed. A `var()` of a custom property is accepted, as the browser
 * checks the arguments only after substitution.
 *
 * Color functions have no prefixed spellings, so the name is compared as
 * written: `-webkit-rgb()` is none.
 *
 * @param {string} text the component's text
 * @param {readonly CSSToken[] | undefined} tokens
 * @param {number} start
 * @param {number} end
 * @return {boolean}
 */
export declare function isColorFunction(text: string, tokens: readonly CSSToken[] | undefined, start: number, end: number): boolean;
//# sourceMappingURL=colorGrammar.d.ts.map