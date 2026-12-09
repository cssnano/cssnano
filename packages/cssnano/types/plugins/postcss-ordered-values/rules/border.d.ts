import type { CSSToken } from '@csstools/css-tokenizer';
import type { Term } from '../lib/tokenize.js';
/**
 * Normalizes `border` to `<line-width> || <line-style> || <color>` order.
 *
 * @param {Term[]} terms
 * @return {CSSToken[] | null}
 */
export declare function normalizeBorder(terms: Term[]): CSSToken[] | null;
/**
 * Normalizes `outline` to `<outline-width> || <outline-style> || <color>` order.
 *
 * @param {Term[]} terms
 * @return {CSSToken[] | null}
 */
export declare function normalizeOutline(terms: Term[]): CSSToken[] | null;
//# sourceMappingURL=border.d.ts.map