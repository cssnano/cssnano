import isColor from '../lib/isColor.js';
import { classifyMathLength, isLength } from '../lib/isLength.js';
import {
  fillSlots,
  isFunction,
  isIdent,
  isPercentage,
  joinSlots,
} from '../lib/tokenize.js';
import generatedGroups from './keywordGroups.json' with { type: 'json' };

/** @import {CSSToken} from '@csstools/css-tokenizer' */
/** @import {Term} from '../lib/tokenize.js' */

// text-decoration: <line> || <style> || <color> || <thickness>
// line: none | [ underline || overline || line-through || blink ] | spelling-error | grammar-error

const lineGroups = generatedGroups['text-decoration-line'];

const keywordGroups = [
  ...lineGroups,
  ['none', 'spelling-error', 'grammar-error'],
  ['solid', 'double', 'dotted', 'dashed', 'wavy'],
  [], // <color>
  ['auto', 'from-font'],
];
const WHOLE_LINE = lineGroups.length;
const COLOR = WHOLE_LINE + 2;
const THICKNESS = WHOLE_LINE + 3;

/** @param {Term} term @param {string} lower */
function slotOf(term, lower) {
  if (isColor(term, lower)) return COLOR;
  if (isIdent(term)) {
    return keywordGroups.findIndex((words) => words.includes(lower));
  }
  const thickness = isFunction(term)
    ? classifyMathLength(term) !== null
    : isLength(term) || isPercentage(term);
  return thickness ? THICKNESS : -1;
}

/**
 * @param {Term[]} terms
 * @return {CSSToken[] | null}
 */
export function normalizeTextDecoration(terms) {
  const slots = fillSlots(terms, THICKNESS + 1, slotOf);
  if (slots === null) return null;
  const lines = slots.slice(0, WHOLE_LINE).filter((line) => line !== undefined);
  if (lines.length > 0 && slots[WHOLE_LINE] !== undefined) return null;
  // The line keywords are one component, so nothing else can split them.
  const first = terms.findIndex((term) => lines.includes(term.tokens));
  const run = terms.slice(first, first + lines.length);
  if (!run.every((term) => lines.includes(term.tokens))) return null;
  return joinSlots(slots);
}
