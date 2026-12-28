import { TokenType } from '@csstools/css-tokenizer';
import cssnanoUtils from '#utils';
import { commentContents, joinsIntoDifferentTokens } from './tokenUtils.js';

const { asciiLowerCase, calcSumFunctions, decoded, mathFunctions } =
  cssnanoUtils;

/** @typedef {import('@csstools/css-tokenizer').CSSToken} CSSToken */
/** @typedef {readonly CSSToken[]} Tokens */
/** @typedef {(comment: string) => boolean | undefined} CanRemove */

// Functions whose argument grammar is <calc-sum>, requiring whitespace
// around '+' and '-' operators.
const calcSumArgumentFunctions = new Set([
  ...mathFunctions.keys(),
  ...calcSumFunctions,
]);

// calc() syntax requires whitespace around these operators.
const mathOperators = new Set(['+', '-']);

/**
 * Track entry into and exit from math function argument lists, whose
 * <calc-sum> grammar requires whitespace around `+` and `-`.
 *
 * @param {boolean[]} parens one entry per open parenthesis: whether it opened a math function
 * @param {CSSToken} token
 * @return {number} change in math function nesting depth
 */
function mathDepthChange(parens, token) {
  const type = token[0];

  if (type === TokenType.Function) {
    // Function tokens may spell names with escapes; the decoded value
    // resolves both.
    const isMathFunction = calcSumArgumentFunctions.has(
      asciiLowerCase(decoded(token))
    );
    parens.push(isMathFunction);
    return isMathFunction ? 1 : 0;
  }

  if (type === TokenType.OpenParen) {
    // A bare parenthesis inherits the math context but owns no depth.
    parens.push(false);
  } else if (type === TokenType.CloseParen && parens.pop()) {
    return -1;
  }

  return 0;
}

/**
 * Whether a whitespace token is a newline after a final backslash, which makes
 * the backslash an invalid escape. The newline must stay, or the backslash
 * would escape whatever follows.
 *
 * @param {string} previousRaw the text of the token before the whitespace
 * @param {string} raw the whitespace
 * @return {boolean}
 */
function isNewlineAfterBackslash(previousRaw, raw) {
  return previousRaw === '\\' && cssnanoUtils.isCSSNewline(raw.charCodeAt(0));
}

/**
 * Reconstruct an ordinary value with comments removed or preserved,
 * normalizing whitespace and math operator spacing.
 *
 * @param {Tokens} tokens the tokens of the value, as written
 * @param {CanRemove} canRemove
 * @return {string}
 */
function normalizeValue(tokens, canRemove) {
  let result = '';
  let pendingSpace = false;
  let started = false;
  let mathDepth = 0;
  // The raw text of the last token kept, which a newline after a backslash checks.
  let lastRaw = '';

  /** @type {boolean[]} */
  const parens = [];

  for (const token of tokens) {
    const [type, raw] = token;

    mathDepth += mathDepthChange(parens, token);

    if (type === TokenType.EOF) {
      continue;
    }

    if (type === TokenType.Whitespace) {
      pendingSpace = true;
      if (isNewlineAfterBackslash(lastRaw, raw)) {
        result += '\n';
        pendingSpace = false;
        lastRaw = '\n';
      }
      continue;
    }

    if (type === TokenType.Comment && canRemove(commentContents(raw))) {
      pendingSpace = started;
      continue;
    }

    // A removed comment must not leave operands touching a math operator.
    if (mathDepth > 0 && type === TokenType.Delim && mathOperators.has(raw)) {
      if (started && !result.endsWith(' ') && !result.endsWith('(')) {
        result += ' ';
      }

      result += raw;
      pendingSpace = true;
      started = true;
      lastRaw = raw;
      continue;
    }

    // Closing punctuation and commas absorb pending whitespace; openers
    // suppress a leading gap.
    if (
      type === TokenType.CloseParen ||
      type === TokenType.CloseSquare ||
      type === TokenType.Comma
    ) {
      pendingSpace = false;
    }

    if (
      pendingSpace &&
      started &&
      !result.endsWith('(') &&
      !result.endsWith('[')
    ) {
      result += ' ';
    }
    pendingSpace = false;
    result += raw;
    started = true;
    lastRaw = raw;
  }

  return result;
}

/**
 * Reconstruct a value with comments removed or preserved. Kept comments
 * pass through byte-exact; removal decisions consult the per-document
 * canRemove.
 *
 * The caller gives the tokens of a text with a comment in it, and the text is
 * returned as it is when it has none.
 *
 * @param {Tokens} tokens the tokens of the text, as written
 * @param {CanRemove} canRemove
 * @param {string=} separator what keeps two tokens apart, when whitespace is preserved
 * @param {boolean=} preserveWhitespace
 * @return {string}
 */
export function replaceComments(
  tokens,
  canRemove,
  separator = ' ',
  preserveWhitespace = false
) {
  if (preserveWhitespace) {
    // The text keeps its own whitespace byte-for-byte. A removed comment leaves
    // a separator only where the tokens around it would join.
    let preserved = '';
    let previousRaw = '';
    let removedComment = false;

    for (const [type, raw] of tokens) {
      if (type === TokenType.EOF) {
        continue;
      }

      if (type === TokenType.Comment && canRemove(commentContents(raw))) {
        removedComment = true;
        continue;
      }

      if (
        removedComment &&
        !cssnanoUtils.isCSSWhitespace(previousRaw.charCodeAt(0)) &&
        joinsIntoDifferentTokens(previousRaw, raw)
      ) {
        preserved += separator;
      }
      preserved += raw;
      previousRaw = raw;
      removedComment = false;
    }

    // Older browsers reject a custom property with nothing after its colon.
    return preserved === '' ? separator : preserved;
  }

  return normalizeValue(tokens, canRemove);
}

/**
 * Reconstruct a selector with comments removed or preserved. Whitespace
 * runs collapse to a single space and trim at the edges; kept comments
 * pass through byte-exact.
 *
 * @param {Tokens} tokens the tokens of the selector, as written
 * @param {CanRemove} canRemove
 * @return {string}
 */
export function replaceCommentsInSelector(tokens, canRemove) {
  let result = '';
  let pendingSpace = false;
  let started = false;
  let removedCommentBefore = false;
  let lastRaw = '';
  // A backslash before a newline is an invalid escape; the newline stays, or the
  // backslash would escape whatever follows.
  let pendingNewline = false;

  for (const [type, raw] of tokens) {
    if (type === TokenType.EOF) {
      continue;
    }

    if (type === TokenType.Whitespace) {
      if (started) {
        if (isNewlineAfterBackslash(lastRaw, raw)) pendingNewline = true;
        pendingSpace = true;
      }
      continue;
    }

    if (type === TokenType.Comment) {
      if (canRemove(commentContents(raw))) {
        removedCommentBefore = true;
        continue;
      }

      if (pendingNewline) {
        result += '\n';
        pendingNewline = false;
      } else if (pendingSpace && started) {
        result += ' ';
      }
      pendingSpace = false;
      result += raw;
      started = true;
      lastRaw = raw;
      removedCommentBefore = false;
      continue;
    }

    // Selector-parser drops whitespace immediately before a comma when a
    // preceding comment is removed. Keep that punctuation normalization
    // while leaving whitespace around combinators intact.
    pendingSpace &&= !(removedCommentBefore && type === TokenType.Comma);

    // A removed comment is not whitespace: where fusing its neighbors would
    // change their tokens, an empty comment keeps the original token stream,
    // whereas a space could add a descendant combinator.
    let separator = '';
    if (pendingNewline) {
      separator = '\n';
      pendingNewline = false;
    } else if (started) {
      if (pendingSpace) {
        separator = ' ';
      } else if (
        removedCommentBefore &&
        joinsIntoDifferentTokens(lastRaw, raw)
      ) {
        separator = '/**/';
      }
    }

    result += separator;
    pendingSpace = false;
    result += raw;
    started = true;
    lastRaw = raw;
    removedCommentBefore = false;
  }

  return result;
}
