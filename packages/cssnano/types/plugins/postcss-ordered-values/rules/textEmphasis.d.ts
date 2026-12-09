import type { CSSToken } from '@csstools/css-tokenizer';
import type { Term } from '../lib/tokenize.js';
/** @import {CSSToken} from '@csstools/css-tokenizer' */
/** @import {Term} from '../lib/tokenize.js' */
/** @type {readonly string[]} */
declare const emphasisFills: readonly string[];
/** @type {readonly string[]} */
declare const emphasisShapes: readonly string[];
/**
 * Normalizes `text-emphasis` (`<'text-emphasis-style'> || <'text-emphasis-color'>`).
 *
 * @param {Term[]} terms
 * @return {CSSToken[] | null}
 */
declare function normalizeTextEmphasis(terms: Term[]): CSSToken[] | null;
export { emphasisFills, emphasisShapes, normalizeTextEmphasis };
//# sourceMappingURL=textEmphasis.d.ts.map