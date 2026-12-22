import cssnanoUtils from '#utils';
import isColor from '../lib/isColor.js';
import { classifyMathLength, isLength } from '../lib/isLength.js';
import {
  isFunction,
  isIdent,
  isPercentage,
  joinSlots,
  name,
} from '../lib/tokenize.js';

/** @import {CSSToken} from '@csstools/css-tokenizer' */
/** @import {Term} from '../lib/tokenize.js' */

const { mathFunctions, vendorUnprefixed } = cssnanoUtils;

const multiLineKeywords = ['underline', 'overline', 'line-through', 'blink'];
export const textDecorationLineGroups = multiLineKeywords.map((word) => [word]);

const standaloneLineKeywords = new Set([
  'none',
  'spelling-error',
  'grammar-error',
]);
const styles = new Set(['solid', 'double', 'dotted', 'dashed', 'wavy']);
const thicknessKeywords = new Set(['auto', 'from-font']);

/**
 * Checks whether a single `text-decoration` term classifies as
 * `<'text-decoration-thickness'>` (`auto | from-font | <length> | <percentage>`),
 * distinguishing valid math expressions from non-length math functions.
 *
 * @param {Term} term
 * @param {string} lower
 * @return {'thickness' | 'invalid' | null}
 */
function classifyThickness(term, lower) {
  if (
    isLength(term) ||
    isPercentage(term) ||
    (isIdent(term) && thicknessKeywords.has(lower))
  ) {
    return 'thickness';
  }
  if (isFunction(term) && mathFunctions.has(vendorUnprefixed(lower))) {
    return classifyMathLength(term) !== null ? 'thickness' : 'invalid';
  }
  return null;
}

/**
 * Normalizes `text-decoration` declarations to
 * `<'text-decoration-line'> <'text-decoration-style'> <'text-decoration-color'> <'text-decoration-thickness'>`.
 * Preserves declarations unchanged when line keywords are split across other
 * components, duplicated, or combined with unknown/substituted terms.
 *
 * @param {Term[]} terms
 * @return {CSSToken[] | null}
 */
export function normalizeTextDecoration(terms) {
  /** @type {(CSSToken[] | undefined)[]} */
  const lineSlots = Array.from({ length: multiLineKeywords.length });
  /** @type {number[]} */
  const multiLineIndices = [];
  /** @type {CSSToken[] | undefined} */
  let standaloneLine;
  /** @type {CSSToken[] | undefined} */
  let style;
  /** @type {CSSToken[] | undefined} */
  let color;
  /** @type {CSSToken[] | undefined} */
  let thickness;

  for (let index = 0; index < terms.length; index++) {
    const term = terms[index];
    const lower = name(term);

    if (isIdent(term)) {
      const lineIndex = multiLineKeywords.indexOf(lower);
      if (lineIndex !== -1) {
        if (
          standaloneLine !== undefined ||
          lineSlots[lineIndex] !== undefined
        ) {
          return null;
        }
        lineSlots[lineIndex] = term.tokens;
        multiLineIndices.push(index);
        continue;
      }

      if (standaloneLineKeywords.has(lower)) {
        if (standaloneLine !== undefined || multiLineIndices.length > 0) {
          return null;
        }
        standaloneLine = term.tokens;
        continue;
      }

      if (styles.has(lower)) {
        if (style !== undefined) return null;
        style = term.tokens;
        continue;
      }
    }

    const thicknessKind = classifyThickness(term, lower);
    if (thicknessKind === 'invalid') return null;
    if (thicknessKind === 'thickness') {
      if (thickness !== undefined) return null;
      thickness = term.tokens;
      continue;
    }

    if (isColor(term, lower)) {
      if (color !== undefined) return null;
      color = term.tokens;
      continue;
    }

    return null;
  }

  // Multi-keyword <'text-decoration-line'> is one component; another slot
  // sitting between two line keywords would be invalid CSS if coalesced.
  for (let index = 1; index < multiLineIndices.length; index++) {
    if (multiLineIndices[index] !== multiLineIndices[index - 1] + 1) {
      return null;
    }
  }

  return joinSlots([standaloneLine, ...lineSlots, style, color, thickness]);
}
