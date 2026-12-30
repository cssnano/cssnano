import type { CSSToken } from '@csstools/css-tokenizer';
import type { Term } from '../lib/tokenize.js';
export type Place = {
    slot: number;
    component: number;
};
/**
 * @param {Term[]} terms
 * @return {CSSToken[] | null}
 */
export declare function normalizeFontVariant(terms: Term[]): CSSToken[] | null;
//# sourceMappingURL=fontVariant.d.ts.map