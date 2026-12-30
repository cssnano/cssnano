/** @import {PairRow, Setter} from './pairFamilyOracle.js' */
import { sameValue } from './pairFamilyGrammar.js';

// CSS Flexible Box Layout 1, sections 7.2 and 7.3.

const basisKeywords = new Set([
  'auto',
  'content',
  'min-content',
  'max-content',
  'fit-content',
]);

/**
 * A non-negative `<number>`, in one spelling.
 *
 * @param {string} token
 * @return {string | undefined}
 */
function factor(token) {
  const number = Number(token);
  return token !== '' && number >= 0 ? String(number) : undefined;
}

/**
 * `<'width'>`: a keyword, a non-negative length or percentage, or a unitless
 * zero, which is the length `0px`.
 *
 * @param {string} token
 * @return {string | undefined}
 */
function basis(token) {
  const lower = token.toLowerCase();
  if (basisKeywords.has(lower)) return lower;
  if (lower === '0') return '0px';
  return /^\d*\.?\d+(?:px|%)$/v.test(lower) ? lower : undefined;
}

/**
 * `none | [ <grow> <shrink>? || <basis> ]`. A unitless zero that follows no
 * two factors is a factor. An omitted grow or shrink is 1. An omitted basis
 * is `0` or `0%`, depending on the specification version and browser; this
 * reads it as `0%`, as browsers do.
 *
 * @param {string} value
 * @return {string[] | undefined}
 */
function flexShorthand(value) {
  const tokens = value.split(/\s+/v);
  if (value.toLowerCase() === 'none') return ['0', '0', 'auto'];
  /** @type {string[]} */
  const factors = [];
  let written;
  let closed = false;
  for (const token of tokens) {
    const number = factor(token);
    if (number !== undefined && factors.length < 2 && !closed) {
      factors.push(number);
      continue;
    }
    const length = basis(token);
    if (length === undefined || written !== undefined) return undefined;
    written = length;
    closed = factors.length > 0;
  }
  return [factors[0] ?? '1', factors[1] ?? '1', written ?? '0%'];
}

/** @return {PairRow} */
export function flexRow() {
  /** @type {Setter} */
  const shorthand = {
    names: ['flex-grow', 'flex-shrink', 'flex-basis'],
    parse: flexShorthand,
  };
  return {
    family: 'flex',
    longhands: { 'flex-grow': '0', 'flex-shrink': '1', 'flex-basis': 'auto' },
    setters: {
      flex: shorthand,
      'flex-grow': sameValue(['flex-grow'], factor),
      'flex-shrink': sameValue(['flex-shrink'], factor),
      'flex-basis': sameValue(['flex-basis'], basis),
    },
  };
}
