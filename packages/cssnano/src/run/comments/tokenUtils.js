import { tokenize, TokenType } from '@csstools/css-tokenizer';

/** @typedef {import('@csstools/css-tokenizer').CSSToken} CSSToken */

/**
 * The comment text without its delimiters. An unclosed comment has no
 * trailing delimiter, so only the leading one is stripped.
 *
 * @param {string} raw
 * @return {string}
 */
export function commentContents(raw) {
  return raw.endsWith('*/') ? raw.slice(2, -2) : raw.slice(2);
}

/**
 * Whether two tokens written side by side would be read as anything but
 * themselves.
 *
 * @param {CSSToken} before
 * @param {CSSToken} after
 * @param {{unicodeRangesAllowed?: boolean}=} mode how the text is tokenized
 * @return {boolean}
 */
export function joinsIntoDifferentTokens(before, after, mode) {
  const [first, second, end] = tokenize({ css: before[1] + after[1], ...mode });
  return (
    end?.[0] !== TokenType.EOF ||
    first[0] !== before[0] ||
    first[1] !== before[1] ||
    second[0] !== after[0] ||
    second[1] !== after[1]
  );
}
