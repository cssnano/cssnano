import isColor from '../lib/isColor.js';
import { isIdent, isString, joinSlots, name } from '../lib/tokenize.js';

/** @import {CSSToken} from '@csstools/css-tokenizer' */
/** @import {Term} from '../lib/tokenize.js' */

// text-emphasis: <'text-emphasis-style'> || <'text-emphasis-color'>
// text-emphasis-style: none | [ [ filled | open ] || [ dot | circle | double-circle | triangle | sesame ] ] | <string>

/** @type {readonly string[]} */
const emphasisFills = ['filled', 'open'];
/** @type {readonly string[]} */
const emphasisShapes = ['dot', 'circle', 'double-circle', 'triangle', 'sesame'];

const fillSet = new Set(emphasisFills);
const shapeSet = new Set(emphasisShapes);

/**
 * Output slots: 0 `none` or a string, 1 fill, 2 shape, 3 color.
 *
 * @param {Term} term
 * @param {string} lower
 * @return {number}
 */
function emphasisSlotOf(term, lower) {
  if (isString(term) || (isIdent(term) && lower === 'none')) return 0;
  if (isIdent(term) && fillSet.has(lower)) return 1;
  if (isIdent(term) && shapeSet.has(lower)) return 2;
  if (isColor(term, lower)) return 3;
  return -1;
}

/**
 * Normalizes `text-emphasis` (`<'text-emphasis-style'> || <'text-emphasis-color'>`).
 *
 * @param {Term[]} terms
 * @return {CSSToken[] | null}
 */
function normalizeTextEmphasis(terms) {
  /** @type {(CSSToken[] | undefined)[]} */
  const slots = Array.from({ length: 4 });
  for (const term of terms) {
    const slot = emphasisSlotOf(term, name(term));
    if (slot === -1 || slots[slot] !== undefined) return null;
    slots[slot] = term.tokens;
  }
  // `none` and a string are each a whole style, so they exclude fill and shape.
  if (
    slots[0] !== undefined &&
    (slots[1] !== undefined || slots[2] !== undefined)
  ) {
    return null;
  }
  // The fill and shape are one component, so a color cannot split them.
  if (terms.length === 3 && slots[3] === terms[1].tokens) return null;
  return joinSlots(slots);
}

export { emphasisFills, emphasisShapes, normalizeTextEmphasis };
