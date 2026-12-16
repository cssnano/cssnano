import cssnanoUtils from '#utils';
import isColor from '../lib/isColor.js';
import { classifyMathLength, isLength } from '../lib/isLength.js';
import { isFunction, isIdent, name, argumentTokens } from '../lib/tokenize.js';

const { mathFunctions, vendorUnprefixed } = cssnanoUtils;

/**
 * A literal zero <length>.
 *
 * @param {import('../lib/tokenize.js').Term} term
 */
const isZeroLength = (term) =>
  isLength(term) &&
  /** @type {{value: number}} */ (term.tokens[0][4])?.value === 0;

/**
 * Blur radius and spread distance default to 0, and the spread cannot be
 * written without the blur, so only trailing zeros are omissible.
 *
 * @param {import('../lib/tokenize.js').Term[]} lengths
 */
function omitTrailingZeros(lengths) {
  while (lengths.length > 2 && isZeroLength(lengths[lengths.length - 1])) {
    lengths.pop();
  }
}

/**
 * Two to four lengths that are contiguous in the argument. The lengths are one
 * component, so a color or inset cannot split them.
 *
 * @param {import('../lib/tokenize.js').Term[]} arg
 * @param {import('../lib/tokenize.js').Term[]} lengths
 */
function isLengthRun(arg, lengths) {
  if (lengths.length < 2 || lengths.length > 4) return false;
  const first = arg.indexOf(lengths[0]);
  return lengths.every((term, index) => arg[first + index] === term);
}

/**
 * @param {import('../lib/tokenize.js').Term[][]} args
 * @return {import('../lib/tokenize.js').Term[][] | null}
 */
function normalize(args) {
  const list = [];
  let hasNone = false;
  for (const arg of args) {
    if (arg.length === 1 && isIdent(arg[0]) && name(arg[0]) === 'none') {
      hasNone = true;
      list.push(arg);
      continue;
    }
    /** @type {import('../lib/tokenize.js').Term[]} */
    const val = [];
    /** @type {Record<'inset'|'color', import('../lib/tokenize.js').Term[]>} */
    const state = {
      inset: [],
      color: [],
    };

    for (const node of arg) {
      const value = name(node);

      if (isFunction(node) && vendorUnprefixed(value) === 'inset') {
        return null;
      }

      if (isLength(node)) {
        val.push(node);
      } else if (
        isFunction(node) &&
        mathFunctions.has(vendorUnprefixed(value))
      ) {
        // Math is only usable as a length here; anything else fails closed
        // rather than being reclassified as a color.
        if (classifyMathLength(node) === null) return null;
        val.push(node);
      } else if (isIdent(node) && value === 'inset') {
        state.inset.push(node);
      } else if (isColor(node, value)) {
        state.color.push(node);
      } else {
        return null;
      }
    }

    if (!isLengthRun(arg, val) || state.color.length > 1) {
      return null;
    }

    omitTrailingZeros(val);

    list.push([...state.inset, ...val, ...state.color]);
  }
  if (args.length > 1 && hasNone) {
    return null;
  }
  return list;
}
/**
 * @param {{ arguments: import('../lib/tokenize.js').Term[][] }} parsed
 * @return {import('@csstools/css-tokenizer').CSSToken[] | null}
 */
function normalizeBoxShadow(parsed) {
  const normalized = normalize(parsed.arguments);
  return normalized === null ? null : argumentTokens(normalized);
}

export default normalizeBoxShadow;
