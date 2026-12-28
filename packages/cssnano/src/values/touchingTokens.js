import { TokenType } from '@csstools/css-tokenizer';

/** @import {CSSToken} from '@csstools/css-tokenizer' */

// Tokens that end in an identifier or a number, which a name written straight
// after them would extend.
const extendedByName = new Set([
  TokenType.Ident,
  TokenType.AtKeyword,
  TokenType.Hash,
  TokenType.Number,
  TokenType.Dimension,
]);

// Tokens that a name written straight before them could take in.
const extendsName = new Set([
  TokenType.Ident,
  TokenType.Function,
  TokenType.URL,
  TokenType.BadURL,
  TokenType.Number,
  TokenType.Dimension,
  TokenType.Percentage,
]);

/**
 * Whether a name that replaces a token needs a space before it.
 *
 * @param {CSSToken | undefined} previous the token the name would touch
 * @return {boolean}
 */
export function joinsNameAfter(previous) {
  return previous !== undefined && extendedByName.has(previous[0]);
}

/**
 * Whether a name that replaces a token needs a space after it.
 *
 * @param {CSSToken | undefined} next the token the name would touch
 * @return {boolean}
 */
export function joinsNameBefore(next) {
  return next !== undefined && extendsName.has(next[0]);
}
