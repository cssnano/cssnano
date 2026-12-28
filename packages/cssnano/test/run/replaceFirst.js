/** @import {CSSToken} from '@csstools/css-tokenizer' */
/** @import {ValueBuffer} from '../../src/values/valueBuffer.js' */

/**
 * Edits a buffer by putting one token in place of its first.
 *
 * @param {ValueBuffer} buffer
 * @param {CSSToken} token
 */
export const replaceFirst = (buffer, token) =>
  buffer.replaceRanges([{ start: 0, end: 1, tokens: [token] }]);
