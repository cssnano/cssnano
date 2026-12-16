import cssnanoUtils from '#utils';
import {
  aspectRatio,
  aspectRatioFeatures,
  calcProductEndTypes,
  calcProductStartTypes,
  closingTypes,
  decoded,
  featureValueIndex,
  mathFunctions,
  openingTypes,
  previousSignificantIndex,
  skipTrivia,
  TokenType,
  whitespaceInsensitiveFunctions,
} from './tokenUtils.js';
import { numeric as numberToken } from '../../../values/tokenConstructors.js';
import { whitespace } from '../../../values/punctuationTokens.js';

/** @import {CSSToken} from '@csstools/css-tokenizer' */
/** @import {TokenEdit} from '../../../values/valueBuffer.js' */

const { numeric } = cssnanoUtils;
/** @typedef {Exclude<ReturnType<typeof cssnanoUtils.balancedTokens>, undefined>['tokens']} Tokens */

/**
 * The ancestors of each token, so a walk up the brackets is one lookup.
 *
 * @typedef {object} Ancestry
 * @property {(number|undefined)[]} parents the nearest opening token around each token
 * @property {(number|undefined)[]} functions the nearest enclosing function token
 * @property {boolean[]} plainGroups whether every enclosing token is a `(` group
 * @property {boolean[]} selectors whether a `selector()` function encloses each token, at any depth
 * @property {boolean[]} attributes whether a `[` attribute selector encloses each token, at any depth
 */

/** @param {CSSToken} token @return {boolean} */
function isSelectorFunction(token) {
  return (
    token[0] === TokenType.Function &&
    String(decoded(token)).toLowerCase() === 'selector'
  );
}

/**
 * @param {ReturnType<typeof cssnanoUtils.balancedTokens>} structure
 * @return {Ancestry}
 */
export function parentIndexes(structure) {
  /** @type {Ancestry} */
  const ancestry = {
    parents: [],
    functions: [],
    plainGroups: [],
    selectors: [],
    attributes: [],
  };
  if (!structure) return ancestry;
  const { parents, functions, plainGroups, selectors, attributes } = ancestry;
  const { tokens: input } = structure;
  const stack = [];
  for (let i = 0; i < input.length; i++) {
    const type = input[i][0];
    const parent = stack.at(-1);
    parents[i] = parent;
    if (parent === undefined) functions[i] = undefined;
    else if (input[parent][0] === TokenType.Function) functions[i] = parent;
    else functions[i] = functions[parent];
    plainGroups[i] =
      parent === undefined ||
      (input[parent][0] === TokenType.OpenParen && plainGroups[parent]);
    selectors[i] =
      parent !== undefined &&
      (selectors[parent] || isSelectorFunction(input[parent]));
    attributes[i] =
      parent !== undefined &&
      (attributes[parent] || input[parent][0] === TokenType.OpenSquare);
    if (openingTypes.has(type)) stack.push(i);
    else if (closingTypes.has(type)) stack.pop();
  }
  return ancestry;
}

/** @param {CSSToken | undefined} token @return {boolean} */
function isSelectorCombinator(token) {
  return (
    token?.[0] === TokenType.Delim &&
    (token[1] === '>' || token[1] === '+' || token[1] === '~')
  );
}

/**
 * Whether the whitespace at `index` may be removed. Inside `selector()` a
 * space is a descendant combinator unless it sits beside `(`, `)`, a comma, or
 * a `>`, `+` or `~` combinator.
 *
 * @param {Tokens} input
 * @param {number} index
 * @param {Ancestry} ancestry
 * @return {boolean}
 */
function isTightWhitespace(input, index, ancestry) {
  const previous = input[index - 1];
  const next = input[index + 1];
  const bounds = [
    previous?.[0] === TokenType.Function,
    previous?.[0] === TokenType.OpenParen,
    next?.[0] === TokenType.CloseParen,
    previous?.[0] === TokenType.Comma,
    next?.[0] === TokenType.Comma,
  ];
  if (ancestry.selectors[index]) {
    // Inside `[…]` a `~` is a match operator, not a combinator.
    const combinator =
      (isSelectorCombinator(previous) || isSelectorCombinator(next)) &&
      !ancestry.attributes[index];
    return combinator || bounds.some(Boolean);
  }
  return [
    ...bounds,
    previous?.[0] === TokenType.Colon,
    next?.[0] === TokenType.Colon,
    previous?.[0] === TokenType.Delim,
    next?.[0] === TokenType.Delim,
  ].some(Boolean);
}

/** @param {unknown} token @return {boolean} */
function isAdditiveOperator(token) {
  return (
    Array.isArray(token) &&
    token[0] === TokenType.Delim &&
    (token[1] === '+' || token[1] === '-')
  );
}

/** @param {Tokens} input @param {number} index @param {Ancestry} ancestry @return {boolean} */
function isRequiredMathOperatorWhitespace(input, index, ancestry) {
  const previous = previousSignificantIndex(input, index - 1);
  const next = skipTrivia(input, index + 1);
  const before = input[previous];
  const after = input[next];
  let operator;
  if (isAdditiveOperator(before)) operator = previous;
  else if (isAdditiveOperator(after)) operator = next;
  if (operator === undefined) return false;

  const parent = ancestry.functions[index];
  if (parent !== undefined) {
    const name = String(decoded(input[parent])).toLowerCase();
    if (whitespaceInsensitiveFunctions.has(name)) return false;
    if (!mathFunctions.has(name)) return true;
  }

  const left = input[previousSignificantIndex(input, operator - 1)];
  const right = input[skipTrivia(input, operator + 1)];
  return (
    calcProductEndTypes.has(left?.[0]) && calcProductStartTypes.has(right?.[0])
  );
}

/** @param {Tokens} input @param {number} name @param {number} left @param {number} slash @param {number} right @param {number} after @param {number} close @return {boolean} */
function isAspectRatioFeature(input, name, left, slash, right, after, close) {
  const a = input[left] ? numeric(input[left]) : false;
  const b = input[right] ? numeric(input[right]) : false;
  const lowerName = String(decoded(input[name])).toLowerCase();
  return (
    aspectRatioFeatures.has(lowerName) &&
    input[slash]?.[0] === TokenType.Delim &&
    input[slash][1] === '/' &&
    input[left]?.[0] === TokenType.Number &&
    input[right]?.[0] === TokenType.Number &&
    a &&
    b &&
    !a.unit &&
    !b.unit &&
    after === close
  );
}

/**
 * The tokens that replace the whitespace token at `index`: none when the space
 * is tight, else one space.
 *
 * @param {Exclude<ReturnType<typeof cssnanoUtils.balancedTokens>, undefined>} structure
 * @param {number} index
 * @param {Ancestry} ancestry
 * @return {CSSToken[]}
 */
function whitespaceReplacement(structure, index, ancestry) {
  const input = structure.tokens;
  const next = input[index + 1];
  const tight = isTightWhitespace(input, index, ancestry);
  const open = ancestry.parents[index];
  const emptyCustomProperty =
    next?.[0] === TokenType.CloseParen &&
    open !== undefined &&
    featureValueIndex(input, open) === structure.endForOpening(open) &&
    decoded(input[skipTrivia(input, open + 1)]).startsWith('--');
  const tightened =
    tight &&
    !emptyCustomProperty &&
    !isRequiredMathOperatorWhitespace(input, index, ancestry);
  return tightened ? [] : [whitespace()];
}

/** @param {Exclude<ReturnType<typeof cssnanoUtils.balancedTokens>, undefined>} structure @param {Ancestry} ancestry @param {TokenEdit[]} changes @return {void} */
export function minifyWhitespace(structure, ancestry, changes) {
  const { tokens: input } = structure;
  const edited = new Set(changes.map(({ start }) => start));
  for (let i = 0; i < input.length; i++) {
    if (input[i][0] !== TokenType.Whitespace || edited.has(i)) continue;
    const replacement = whitespaceReplacement(structure, i, ancestry);
    // A space that already spells its replacement is no edit, so the buffer keeps its text.
    const spelled = replacement.length === 0 ? '' : ' ';
    if (spelled === input[i][1]) continue;
    changes.push({ start: i, end: i + 1, tokens: replacement });
  }
}

/** @param {boolean} supports @param {Exclude<ReturnType<typeof cssnanoUtils.balancedTokens>, undefined>} structure @param {Ancestry} ancestry @param {TokenEdit[]} changes @return {void} */
export function minifyAspectRatios(supports, structure, ancestry, changes) {
  const { tokens: input } = structure;
  for (let open = 0; open < input.length; open++) {
    if (
      input[open][0] !== TokenType.OpenParen ||
      (supports
        ? !ancestry.plainGroups[open]
        : ancestry.parents[open] !== undefined)
    )
      continue;
    const close = /** @type {number} */ (structure.endForOpening(open));
    const left = featureValueIndex(input, open);
    if (left < 0) continue;
    const name = skipTrivia(input, open + 1);
    const slash = skipTrivia(input, left + 1);
    const right = skipTrivia(input, slash + 1);
    const after = skipTrivia(input, right + 1);
    if (!isAspectRatioFeature(input, name, left, slash, right, after, close))
      continue;
    const a = numeric(input[left]);
    const b = numeric(input[right]);
    if (
      !a ||
      !b ||
      !Number.isFinite(a.number) ||
      a.number < 0 ||
      !Number.isFinite(b.number) ||
      b.number < 0 ||
      (a.number === 0 && b.number === 0)
    )
      continue;
    const ratio = aspectRatio(input[left][1], input[right][1]);
    if (!ratio) continue;
    const [x, y] = ratio;
    changes.push(
      { start: left, end: left + 1, tokens: [numberToken(String(x))] },
      { start: right, end: right + 1, tokens: [numberToken(String(y))] }
    );
  }
}
