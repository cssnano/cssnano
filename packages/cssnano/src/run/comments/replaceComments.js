import { TokenType } from '@csstools/css-tokenizer';
import cssnanoUtils from '#utils';
import { isUnclosedComment } from '../../ir/keptComments.js';
import { endsInHexEscape } from '../../values/touchingTokens.js';
import { tokensText } from '../../values/tokensText.js';
import { commentContents, joinsIntoDifferentTokens } from './tokenUtils.js';

/** @typedef {import('@csstools/css-tokenizer').CSSToken} CSSToken */
/** @typedef {readonly CSSToken[]} Tokens */
/** @typedef {(comment: string) => boolean | undefined} CanRemove */
/** @import {TokenizeMode} from '../../values/valueBuffer.js' */

/**
 * Whether a whitespace token is a newline after a final backslash, which makes
 * the backslash an invalid escape. The newline must stay, or the backslash
 * would escape whatever follows.
 *
 * @param {CSSToken | undefined} previous the token before the whitespace
 * @param {string} raw the whitespace
 * @return {boolean}
 */
function isNewlineAfterBackslash(previous, raw) {
  return previous?.[1] === '\\' && cssnanoUtils.isCSSNewline(raw.charCodeAt(0));
}

// Beside a delimiter, whitespace can change the meaning: it makes a `+` a
// `calc()` operator, and breaks `>=` and `ns|name`. Beside a comma, a bracket
// or a kept comment, it is not needed.
const noSpaceBeside = [
  TokenType.Delim,
  TokenType.Comma,
  TokenType.Colon,
  TokenType.Comment,
];
const noSpaceAfter = new Set([
  ...noSpaceBeside,
  TokenType.Function,
  TokenType.OpenParen,
  TokenType.OpenSquare,
  TokenType.OpenCurly,
]);
const noSpaceBefore = new Set([
  ...noSpaceBeside,
  TokenType.CloseParen,
  TokenType.CloseSquare,
  TokenType.CloseCurly,
]);

/**
 * What stands between two tokens that had only comments between them. Where
 * whitespace cannot change the meaning, two components take a space, which the
 * later stages expect between them. Elsewhere a comment is not whitespace, so
 * an empty one stays only where the tokens would join.
 *
 * @param {CSSToken} before
 * @param {CSSToken} after
 * @param {boolean} spaceSeparates
 * @param {TokenizeMode | undefined} mode
 * @return {string}
 */
function separatorBetween(before, after, spaceSeparates, mode) {
  if (
    spaceSeparates &&
    !noSpaceAfter.has(before[0]) &&
    !noSpaceBefore.has(after[0])
  ) {
    return ' ';
  }
  return joinsIntoDifferentTokens(before, after, mode) ? '/**/' : '';
}

/**
 * Reconstruct a text without the comments that go. A gap that loses a comment
 * becomes its first whitespace, or the separator its neighbours need. All else
 * passes through byte-exact.
 *
 * @param {Tokens} tokens the tokens of the text, as written
 * @param {CanRemove} canRemove
 * @param {boolean=} spaceSeparates whether whitespace between two components of the text cannot change its meaning
 * @param {TokenizeMode=} mode how the text is tokenized
 * @return {string}
 */
export function replaceComments(
  tokens,
  canRemove,
  spaceSeparates = false,
  mode = undefined
) {
  let result = '';
  /** @type {CSSToken | undefined} the last token kept */
  let previous;
  // The gap since then: its whitespace, the first run of it, and whether it
  // lost a comment.
  let gap = '';
  let firstWhitespace = '';
  let removed = false;

  for (const token of tokens) {
    const [type, raw] = token;

    if (type === TokenType.EOF) {
      continue;
    }

    if (type === TokenType.Whitespace) {
      gap += raw;
      firstWhitespace ||= raw;
      continue;
    }

    if (type === TokenType.Comment && canRemove(commentContents(raw))) {
      removed = true;
      continue;
    }

    if (!removed) {
      result += gap;
    } else if (previous !== undefined) {
      const separator =
        firstWhitespace ||
        separatorBetween(previous, token, spaceSeparates, mode);
      // The comment ended a hex escape, which would now take in the whitespace.
      if (
        cssnanoUtils.isCSSWhitespace(separator.charCodeAt(0)) &&
        endsInHexEscape(previous)
      ) {
        result += ' ';
      }
      result += separator;
    }
    result += raw;
    previous = token;
    gap = '';
    firstWhitespace = '';
    removed = false;
  }

  if (!removed) return result + gap;
  return isNewlineAfterBackslash(previous, firstWhitespace)
    ? result + '\n'
    : result;
}

/**
 * Text that a browser compares keeps its comments, except an unclosed one at
 * its end, which would take in everything written after the text. Only another
 * plugin can put one there.
 *
 * @param {Tokens} tokens the tokens of the text, as written
 * @param {CanRemove} canRemove
 * @return {string | undefined} the text without that comment, or undefined when it has none to remove
 */
export function withoutUnclosedComment(tokens, canRemove) {
  const last = tokens.at(-1);
  if (last?.[0] !== TokenType.Comment) return;
  const raw = last[1];
  if (!isUnclosedComment(raw)) return;
  if (!canRemove(raw.slice(2))) return;
  return tokensText(tokens.slice(0, -1));
}
