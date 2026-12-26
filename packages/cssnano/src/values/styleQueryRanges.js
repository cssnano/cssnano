import cssnanoUtils from '#utils';

/** @import {CSSToken} from '@csstools/css-tokenizer' */

const { asciiLowerCase, decoded, TokenType } = cssnanoUtils;

/**
 * @param {CSSToken} token
 * @returns {boolean} whether the token opens a `style()` query
 */
export function opensStyleQuery(token) {
  return (
    token[0] === TokenType.Function &&
    asciiLowerCase(decoded(token)) === 'style'
  );
}

/**
 * The token ranges of the `style()` queries in a container prelude or a value,
 * as [start, end) indexes. A style query matches a custom property as written.
 *
 * @param {readonly CSSToken[]} list
 * @returns {[number, number][]}
 */
export function styleQueryRanges(list) {
  /** @type {[number, number][]} */
  const ranges = [];
  for (let start = 0; start < list.length; start++) {
    if (!opensStyleQuery(list[start])) continue;
    let depth = 0;
    let end = start;
    do {
      const type = list[end][0];
      if (type === TokenType.Function || type === TokenType.OpenParen) depth++;
      else if (type === TokenType.CloseParen) depth--;
      end++;
    } while (depth > 0 && end < list.length);
    ranges.push([start, end]);
    start = end - 1;
  }
  return ranges;
}
