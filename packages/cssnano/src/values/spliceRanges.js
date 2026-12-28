import { whitespace } from './punctuationTokens.js';
import { endsInHexEscape, tokensJoin } from './touchingTokens.js';

/** @import {CSSToken} from '@csstools/css-tokenizer' */
/** @import {TokenEdit} from './valueBuffer.js' */

/**
 * Appends a token that an edit has brought next to the last one, with a space
 * when the two would otherwise read back differently. A hex escape takes in one
 * space, so it gets one of its own first.
 *
 * @param {CSSToken[]} next
 * @param {CSSToken} token
 */
function pushApart(next, token) {
  const last = next.length - 1;
  if (last >= 0 && tokensJoin(next[last], token)) {
    if (endsInHexEscape(next[last])) next[last] = withSpace(next[last]);
    next.push(whitespace());
  }
  next.push(token);
}

/**
 * The same token with a space that ends its escape.
 *
 * @param {CSSToken} token
 * @return {CSSToken}
 */
function withSpace([type, text, start, end, data]) {
  return /** @type {CSSToken} */ ([type, text + ' ', start, end, data]);
}

/**
 * A new token list with each edit's range replaced, O(n + m) for n tokens and
 * m replacement tokens. Indexes refer to the list before the call, and the
 * edits are in ascending order without overlap. Where an edit makes two tokens
 * touch that would join, a space separates them.
 *
 * @param {readonly CSSToken[]} list
 * @param {readonly TokenEdit[]} edits
 * @return {CSSToken[]}
 */
function spliceRanges(list, edits) {
  /** @type {CSSToken[]} */
  const next = [];
  let cursor = 0;
  // Whether the next token written may touch a new neighbour.
  let edited = false;
  for (const edit of edits) {
    if (cursor < edit.start) {
      if (edited) pushApart(next, list[cursor]);
      else next.push(list[cursor]);
      for (let index = cursor + 1; index < edit.start; index++) {
        next.push(list[index]);
      }
    }
    const replacement = edit.tokens;
    if (replacement.length > 0) {
      pushApart(next, replacement[0]);
      for (let index = 1; index < replacement.length; index++) {
        next.push(replacement[index]);
      }
    }
    edited = true;
    cursor = edit.end;
  }
  if (cursor < list.length) {
    if (edited) pushApart(next, list[cursor]);
    else next.push(list[cursor]);
    for (let index = cursor + 1; index < list.length; index++) {
      next.push(list[index]);
    }
  }
  return next;
}

export { spliceRanges };
