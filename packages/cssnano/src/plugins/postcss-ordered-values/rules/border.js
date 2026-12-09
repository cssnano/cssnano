import { lineStyles, lineWidthKeywords } from '../../../ir/spec.js';
import isColor from '../lib/isColor.js';
import { classifyMathLength, isLength } from '../lib/isLength.js';
import { fillSlots, isFunction, joinSlots } from '../lib/tokenize.js';

/** @import {CSSToken} from '@csstools/css-tokenizer' */
/** @import {Term} from '../lib/tokenize.js' */

// border: <line-width> || <line-style> || <color>
// outline: <outline-width> || <outline-style> || <color>, where style also takes auto

/** @param {Term} term @param {string} lower */
const isWidth = (term, lower) => {
  if (isFunction(term)) return classifyMathLength(term) !== null;
  return lineWidthKeywords.has(lower) || isLength(term);
};

/** @param {Term} term @param {string} lower @param {boolean} allowAuto */
const isStyle = (term, lower, allowAuto) =>
  !isFunction(term) &&
  (lineStyles.has(lower) || (allowAuto && lower === 'auto'));

/** Output order: width, style, color. */
const WIDTH = 0;
const STYLE = 1;
const COLOR = 2;

/**
 * @param {Term} term
 * @param {string} lower
 * @return {number}
 */
function borderSlotOf(term, lower) {
  if (isStyle(term, lower, false)) return STYLE;
  if (isWidth(term, lower)) return WIDTH;
  if (isColor(term, lower)) return COLOR;
  return -1;
}

/**
 * @param {Term} term
 * @param {string} lower
 * @return {number}
 */
function outlineSlotOf(term, lower) {
  if (isStyle(term, lower, true)) return STYLE;
  if (isWidth(term, lower)) return WIDTH;
  if (isColor(term, lower)) return COLOR;
  return -1;
}

/**
 * @param {Term[]} terms
 * @param {(term: Term, lower: string) => number} slotOf
 * @return {CSSToken[] | null}
 */
function normalizeSlots(terms, slotOf) {
  const slots = fillSlots(terms, 3, slotOf);
  return slots === null ? null : joinSlots(slots);
}

/**
 * Normalizes `border` to `<line-width> || <line-style> || <color>` order.
 *
 * @param {Term[]} terms
 * @return {CSSToken[] | null}
 */
export function normalizeBorder(terms) {
  return normalizeSlots(terms, borderSlotOf);
}

/**
 * Normalizes `outline` to `<outline-width> || <outline-style> || <color>` order.
 *
 * @param {Term[]} terms
 * @return {CSSToken[] | null}
 */
export function normalizeOutline(terms) {
  return normalizeSlots(terms, outlineSlotOf);
}
