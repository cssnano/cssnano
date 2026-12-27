import cssnanoUtils from '#utils';
import { fillSlots, isFunction, isIdent, joinSlots } from '../lib/tokenize.js';

/** @import {CSSToken} from '@csstools/css-tokenizer' */
/** @import {Term} from '../lib/tokenize.js' */

const { isTrivia } = cssnanoUtils;

// clip-path: <clip-source> | [ <basic-shape> || <geometry-box> ] | none
// shape-outside: none | [ <basic-shape> || <shape-box> ] | <image>

const basicShapeFunctions = new Set([
  'circle',
  'ellipse',
  'inset',
  'path',
  'polygon',
  'rect',
  'shape',
  'xywh',
]);

const shapeBoxes = new Set([
  'border-box',
  'content-box',
  'margin-box',
  'padding-box',
]);

const geometryBoxes = new Set([
  ...shapeBoxes,
  'fill-box',
  'stroke-box',
  'view-box',
]);

/**
 * Whether a nested function term carries at least one non-trivia argument token.
 *
 * @param {Term} term
 * @return {boolean}
 */
function hasFunctionArgs(term) {
  const { tokens } = term;
  for (let index = 1; index < tokens.length - 1; index++) {
    if (!isTrivia(tokens[index])) return true;
  }
  return false;
}

/**
 * @param {Set<string>} boxKeywords
 * @return {(terms: Term[]) => CSSToken[] | null}
 */
function createShapeNormalizer(boxKeywords) {
  /**
   * @param {Term} term
   * @param {string} lower
   * @return {number}
   */
  const slotOf = (term, lower) => {
    if (isFunction(term) && basicShapeFunctions.has(lower)) {
      return hasFunctionArgs(term) ? 0 : -1;
    }
    if (isIdent(term) && boxKeywords.has(lower)) {
      return 1;
    }
    return -1;
  };

  return (terms) => {
    if (terms.length !== 2) return null;
    const slots = fillSlots(terms, 2, slotOf);
    return slots === null ? null : joinSlots(slots);
  };
}

export const normalizeClipPath = createShapeNormalizer(geometryBoxes);
export const normalizeShapeOutside = createShapeNormalizer(shapeBoxes);
