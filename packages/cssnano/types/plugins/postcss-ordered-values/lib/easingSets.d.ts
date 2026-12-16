/** Keyword <easing-function>s from @webref/css. */
export declare const easingKeywords: Set<string>;
/** Function-shaped <easing-function>s from @webref/css. */
export declare const easingFunctionNames: Set<string>;
/**
 * Whether a term is an <easing-function>: a keyword or a function-shaped one.
 *
 * @param {import('./tokenize.js').Term} term
 * @param {string} lower the term's lowercased name
 * @return {boolean}
 */
export declare function isEasingFunction(term: import('./tokenize.js').Term, lower: string): boolean;
//# sourceMappingURL=easingSets.d.ts.map