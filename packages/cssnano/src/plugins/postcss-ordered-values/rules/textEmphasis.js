import {
  isDelim,
  isFunction,
  isHash,
  isIdent,
  isString,
  joinTokens,
  name,
  reservedIdentKeywords,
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
const colorFunctions = new Set([
  'rgb',
  'rgba',
  'hsl',
  'hsla',
  'hwb',
  'lab',
  'lch',
  'oklab',
  'oklch',
  'color',
  'color-mix',
  'light-dark',
]);

/**
 * @param {Term} term
 * @param {string} lower
 * @return {boolean}
 */
function isEmphasisColor(term, lower) {
  if (isHash(term)) return true;
  if (isFunction(term)) return colorFunctions.has(lower);
  if (isIdent(term)) {
    return (
      lower !== 'auto' &&
      lower !== 'none' &&
      !reservedIdentKeywords.has(lower) &&
      !emphasisFills.has(lower) &&
      !emphasisShapes.has(lower)
    );
  }
  return false;
}

/**
 * Normalizes `text-emphasis-style` (`[ filled | open ] || [ dot | circle | double-circle | triangle | sesame ]`).
 *
 * @param {Term[]} terms
 * @return {CSSToken[] | null}
 */
function normalizeTextEmphasisStyle(terms) {
  /** @type {CSSToken[] | undefined} */
  let fill;
  /** @type {CSSToken[] | undefined} */
  let shape;

  for (const term of terms) {
    if (!isIdent(term)) return null;
    const lower = name(term);
    if (emphasisFills.has(lower)) {
      if (fill) return null;
      fill = term.tokens;
    } else if (emphasisShapes.has(lower)) {
      if (shape) return null;
      shape = term.tokens;
    } else {
      return null;
    }
  }

  return joinTokens(
    [fill, shape].filter((group) => group !== undefined),
    whitespace()
  );
}

/**
 * Classifies one `text-emphasis` term into its slot (`standalone`, `fill`, `shape`, or `color`).
 *
 * @param {Term} term
 * @return {'standalone' | 'fill' | 'shape' | 'color' | null}
 */
function classifyEmphasisTerm(term) {
  if (isDelim(term, '/')) return null;
  if (isString(term)) return 'standalone';

  const lower = name(term);
  if (isIdent(term)) {
    if (lower === 'none') return 'standalone';
    if (emphasisFills.has(lower)) return 'fill';
    if (emphasisShapes.has(lower)) return 'shape';
  }
  return isEmphasisColor(term, lower) ? 'color' : null;
}

/**
 * Normalizes `text-emphasis` (`<'text-emphasis-style'> || <'text-emphasis-color'>`).
 *
 * @param {Term[]} terms
 * @return {CSSToken[] | null}
 */
function normalizeTextEmphasis(terms) {
  /** @type {Partial<Record<'standalone' | 'fill' | 'shape' | 'color', CSSToken[]>>} */
  const slots = {};

  for (const term of terms) {
    const kind = classifyEmphasisTerm(term);
    if (!kind || slots[kind] !== undefined) return null;
    slots[kind] = term.tokens;
  }

  if (slots.standalone && (slots.fill || slots.shape)) return null;

  return joinTokens(
    [slots.standalone, slots.fill, slots.shape, slots.color].filter(
      (group) => group !== undefined
    ),
    whitespace()
  );
}

export { normalizeTextEmphasis, normalizeTextEmphasisStyle };
