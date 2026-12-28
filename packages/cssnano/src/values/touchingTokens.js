import { TokenType } from '@csstools/css-tokenizer';

/** @import {CSSToken} from '@csstools/css-tokenizer' */

// Tokens that start an identifier, so a name written before them takes them in.
const startsName = new Set([
  TokenType.Ident,
  TokenType.Function,
  TokenType.URL,
  TokenType.BadURL,
  TokenType.UnicodeRange,
  TokenType.CDC,
]);

const numeric = new Set([
  TokenType.Number,
  TokenType.Dimension,
  TokenType.Percentage,
]);

// A number and the `e` of an exponent, which a signed number would complete.
const openExponent = /^[^eE\\]*[eE]$/v;
const signedExponent = /^\+[0-9]/v;
const fraction = /[.eE]/v;
const openHexEscape = /(?<!\\)(?:\\\\)*\\[0-9A-Fa-f]{1,6}$/v;

/** @param {string} character */
const isDigit = (character) => character >= '0' && character <= '9';

/**
 * Whether a number continues a name, as its digit or `-` is part of one.
 *
 * @param {CSSToken} left
 * @param {CSSToken} right
 */
function nameTakesIn(left, right) {
  const lead = right[1][0];
  if (isDigit(lead) || lead === '-') return true;
  return (
    left[0] === TokenType.Dimension &&
    openExponent.test(left[1]) &&
    signedExponent.test(right[1])
  );
}

/**
 * Whether a delimiter continues a name: `-` is part of one, and `>` after `--`
 * closes an HTML comment.
 *
 * @param {CSSToken} left
 * @param {CSSToken} right
 */
function delimContinuesName(left, right) {
  return right[1] === '-' || (right[1] === '>' && left[1] === '--');
}

/**
 * Whether a delimiter and a number would read as something else.
 *
 * @param {string} delim
 * @param {string} number
 */
function delimTakesIn(delim, number) {
  const lead = number[0];
  switch (delim) {
    case '#':
      return isDigit(lead) || lead === '-';
    case '-':
      return lead !== '+';
    case '+':
      return isDigit(lead) || lead === '.';
    case '.':
      return isDigit(lead);
    default:
      return false;
  }
}

/**
 * @param {CSSToken} left a delimiter
 * @param {CSSToken} right
 */
function delimJoins(left, right) {
  const delim = left[1];
  if (delim === '/') return right[1] === '*';
  if (delim === '#' || delim === '@' || delim === '-') {
    if (startsName.has(right[0])) return true;
    if (right[0] === TokenType.Delim) {
      return right[1] === '-' && delim !== '@';
    }
  }
  return numeric.has(right[0]) && delimTakesIn(delim, right[1]);
}

/**
 * @param {CSSToken} left a number
 * @param {CSSToken} right
 */
function numberJoins(left, right) {
  if (startsName.has(right[0])) return true;
  if (right[0] === TokenType.Delim) return right[1] === '%';
  if (!numeric.has(right[0])) return false;
  const lead = right[1][0];
  return isDigit(lead) || (lead === '.' && !fraction.test(left[1]));
}

/**
 * Whether two tokens written together read back differently. A lone `\` is not
 * covered: a space cannot keep it apart.
 *
 * @param {CSSToken} left
 * @param {CSSToken} right
 * @return {boolean}
 */
export function tokensJoin(left, right) {
  switch (left[0]) {
    case TokenType.Ident:
    case TokenType.AtKeyword:
    case TokenType.Hash:
    case TokenType.Dimension:
      if (startsName.has(right[0])) return true;
      if (numeric.has(right[0])) return nameTakesIn(left, right);
      if (right[0] === TokenType.Delim) return delimContinuesName(left, right);
      return right[0] === TokenType.OpenParen && left[0] === TokenType.Ident;
    case TokenType.Number:
      return numberJoins(left, right);
    case TokenType.Delim:
      return delimJoins(left, right);
    default:
      return false;
  }
}

/**
 * Whether a token ends in a hex escape that would take in a following space.
 *
 * @param {CSSToken} token
 * @return {boolean}
 */
export function endsInHexEscape(token) {
  return textEndsInHexEscape(token[1]);
}

/**
 * `endsInHexEscape` for text.
 *
 * @param {string} text
 * @return {boolean}
 */
export function textEndsInHexEscape(text) {
  return text.includes('\\') && openHexEscape.test(text);
}

/**
 * The same token with a space that ends its escape.
 *
 * @param {CSSToken} token
 * @return {CSSToken}
 */
export function withSpace([type, text, start, end, data]) {
  return /** @type {CSSToken} */ ([type, text + ' ', start, end, data]);
}
