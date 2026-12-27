import type { CSSToken } from '@csstools/css-tokenizer';
import type { Term } from '../lib/tokenize.js';
export type SlotSpec = {
    kind: 'ident' | 'func';
    names: readonly string[];
};
declare const normalizeFontVariantAlternates: (terms: Term[]) => CSSToken[] | null;
declare const normalizeFontVariant: (terms: Term[]) => CSSToken[] | null;
export { normalizeFontVariant, normalizeFontVariantAlternates };
//# sourceMappingURL=fontVariant.d.ts.map