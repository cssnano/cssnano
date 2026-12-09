import type { CSSToken } from '@csstools/css-tokenizer';
/**
 * @param {import('../lib/tokenize.js').Term[]} grid
 * @param {number} [maxLines=2] Maximum number of <grid-line>s the property accepts.
 * @return {CSSToken[] | null}
 */
declare const normalizeGridColumnRow: (grid: import('../lib/tokenize.js').Term[], maxLines?: number) => CSSToken[] | null;
export { normalizeGridColumnRow };
//# sourceMappingURL=grid.d.ts.map