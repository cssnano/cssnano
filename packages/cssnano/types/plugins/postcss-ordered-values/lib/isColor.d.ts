/**
 * Whether a term is a CSS color: a valid hex hash, a spec-defined color
 * function (with no prefixed spellings), or a color keyword. Any other word
 * or hash is not a color, so a value that names one is left as written.
 *
 * @param {import('./tokenize.js').Term} term
 * @param {string} lower
 * @return {boolean}
 */
export default function isColor(term: import('./tokenize.js').Term, lower: string): boolean;
//# sourceMappingURL=isColor.d.ts.map