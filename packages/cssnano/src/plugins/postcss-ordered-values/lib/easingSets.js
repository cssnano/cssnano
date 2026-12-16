import easingFunctions from '../rules/easingFunctions.json' with { type: 'json' };
import { isFunction, isIdent } from './tokenize.js';

/** Keyword <easing-function>s from @webref/css. */
export const easingKeywords = new Set(easingFunctions.keywords);

/** Function-shaped <easing-function>s from @webref/css. */
export const easingFunctionNames = new Set(easingFunctions.functions);

/**
 * Whether a term is an <easing-function>: a keyword or a function-shaped one.
 *
 * @param {import('./tokenize.js').Term} term
 * @param {string} lower the term's lowercased name
 * @return {boolean}
 */
export function isEasingFunction(term, lower) {
  return (
    (isFunction(term) && easingFunctionNames.has(lower)) ||
    (isIdent(term) && easingKeywords.has(lower))
  );
}
