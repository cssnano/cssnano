import type { CSSToken } from '@csstools/css-tokenizer';
import type { Term } from '../lib/tokenize.js';
export declare const textDecorationLineGroups: string[][];
/**
 * Normalizes `text-decoration` declarations to
 * `<'text-decoration-line'> <'text-decoration-style'> <'text-decoration-color'> <'text-decoration-thickness'>`.
 * Preserves declarations unchanged when line keywords are split across other
 * components, duplicated, or combined with unknown/substituted terms.
 *
 * @param {Term[]} terms
 * @return {CSSToken[] | null}
 */
export declare function normalizeTextDecoration(terms: Term[]): CSSToken[] | null;
//# sourceMappingURL=textDecoration.d.ts.map