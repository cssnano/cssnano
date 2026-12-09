import isColor from '../lib/isColor.js';
import {
  isIdent,
  isString,
  joinTokens,
  name,
  orderKeywords,
} from '../lib/tokenize.js';
import { whitespace } from '../../../values/punctuationTokens.js';

/** @import {CSSToken} from '@csstools/css-tokenizer' */
/** @import {Term} from '../lib/tokenize.js' */

// text-emphasis: <'text-emphasis-style'> || <'text-emphasis-color'>
// text-emphasis-style: none | [ [ filled | open ] || [ dot | circle | double-circle | triangle | sesame ] ] | <string>

const emphasisFills = new Set(['filled', 'open']);
const emphasisShapes = new Set([
  'dot',
  'circle',
  'double-circle',
  'triangle',
  'sesame',
]);
const emphasisStyleSlots = [emphasisFills, emphasisShapes];

/**
 * Normalizes `text-emphasis-style` (`[ filled | open ] || [ dot | circle | double-circle | triangle | sesame ]`).
 *
 * @param {Term[]} terms
 * @return {CSSToken[] | null}
 */
function normalizeTextEmphasisStyle(terms) {
  return orderKeywords(terms, emphasisStyleSlots);
}

/**
 * Normalizes `text-emphasis` (`<'text-emphasis-style'> || <'text-emphasis-color'>`).
 *
 * @param {Term[]} terms
 * @return {CSSToken[] | null}
 */
function normalizeTextEmphasis(terms) {
  // Ordered slots: [none | <string>, fill, shape, color]
  /** @type {(CSSToken[] | undefined)[]} */
  const ordered = [undefined, undefined, undefined, undefined];

  for (const term of terms) {
    const lower = name(term);
    let slot = -1;
    if (isString(term) || (isIdent(term) && lower === 'none')) {
      slot = 0;
    } else if (isIdent(term) && emphasisFills.has(lower)) {
      slot = 1;
    } else if (isIdent(term) && emphasisShapes.has(lower)) {
      slot = 2;
    } else if (isColor(term, lower)) {
      slot = 3;
    }
    if (slot === -1 || ordered[slot] !== undefined) return null;
    ordered[slot] = term.tokens;
  }

  if (
    ordered[0] !== undefined &&
    (ordered[1] !== undefined || ordered[2] !== undefined)
  ) {
    return null;
  }

  return joinTokens(
    ordered.filter((group) => group !== undefined),
    whitespace()
  );
}

export { normalizeTextEmphasis, normalizeTextEmphasisStyle };
