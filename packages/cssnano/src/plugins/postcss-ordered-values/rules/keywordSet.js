import { isIdent, joinTokens, name } from '../lib/tokenize.js';
import { whitespace } from '../../../values/punctuationTokens.js';

/** @import {CSSToken} from '@csstools/css-tokenizer' */
/** @import {Term} from '../lib/tokenize.js' */

/**
 * Creates a canonical normalizer for properties whose grammar is a `||` set of
 * disjoint keyword groups (`slot1 || slot2 || ...`).
 *
 * @param {readonly Set<string>[]} slots Ordered keyword groups.
 * @return {(terms: Term[]) => CSSToken[] | null}
 */
function createKeywordSlotNormalizer(slots) {
  return (terms) => {
    /** @type {(CSSToken[] | undefined)[]} */
    const ordered = Array.from({ length: slots.length });

    for (const term of terms) {
      if (!isIdent(term)) return null;
      const lower = name(term);
      const slotIndex = slots.findIndex((group) => group.has(lower));
      if (slotIndex === -1 || ordered[slotIndex] !== undefined) return null;
      ordered[slotIndex] = term.tokens;
    }

    return joinTokens(
      ordered.filter((group) => group !== undefined),
      whitespace()
    );
  };
}

// font-synthesis: none | [ weight || style || small-caps || position ]
const normalizeFontSynthesis = createKeywordSlotNormalizer([
  new Set(['weight']),
  new Set(['style']),
  new Set(['small-caps']),
  new Set(['position']),
]);

// hanging-punctuation: none | [ first || [ force-end | allow-end ] || last ]
const normalizeHangingPunctuation = createKeywordSlotNormalizer([
  new Set(['first']),
  new Set(['force-end', 'allow-end']),
  new Set(['last']),
]);

export { normalizeFontSynthesis, normalizeHangingPunctuation };
