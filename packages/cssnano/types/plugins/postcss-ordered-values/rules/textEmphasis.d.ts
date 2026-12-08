import type { CSSToken } from '@csstools/css-tokenizer';
import type { Term } from '../lib/tokenize.js';
/**
 * Normalizes `text-emphasis-style` (`[ filled | open ] || [ dot | circle | double-circle | triangle | sesame ]`).
 *
 * @param {Term[]} terms
 * @return {CSSToken[] | null}
 */
declare function normalizeTextEmphasisStyle(terms: Term[]): CSSToken[] | null;
/**
 * Normalizes `text-emphasis` (`<'text-emphasis-style'> || <'text-emphasis-color'>`).
 *
 * @param {Term[]} terms
 * @return {CSSToken[] | null}
 */
declare function normalizeTextEmphasis(terms: Term[]): CSSToken[] | null;
export { normalizeTextEmphasis, normalizeTextEmphasisStyle };
//# sourceMappingURL=textEmphasis.d.ts.map