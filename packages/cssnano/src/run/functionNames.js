import { TokenType } from '@csstools/css-tokenizer';
import asciiLowerCase from '../utils/asciiLowerCase.js';
import lowercasedName from '../utils/lowercasedName.js';

/** @import {CSSToken} from '@csstools/css-tokenizer' */
/** @import {ValueBuffer} from '../values/valueBuffer.js' */
/** @import {TokenEdit} from '../values/valueBuffer.js' */

/**
 * Lowercases the function names of a value, including `url(` of an unquoted
 * URL, which CSS compares case-insensitively. A legacy IE `expression()` holds
 * JavaScript, so its whole value stays, as does a name after the `.` of a
 * `progid:` filter.
 *
 * @param {ValueBuffer} buffer
 * @return {void}
 */
export default function lowercaseFunctionNames(buffer) {
  const tokens = buffer.tokens();
  /** @type {TokenEdit[] | undefined} */
  let edits;
  for (let index = 0; index < tokens.length; index++) {
    const token = tokens[index];
    const [type, text] = token;
    if (type !== TokenType.Function && type !== TokenType.URL) continue;
    if (
      type === TokenType.Function &&
      asciiLowerCase(token[4].value) === 'expression'
    ) {
      return;
    }
    const name = text.slice(0, text.indexOf('('));
    const lowered = lowercasedName(name);
    const previous = tokens[index - 1];
    if (
      lowered === name ||
      (previous?.[0] === TokenType.Delim && previous[1] === '.')
    ) {
      continue;
    }
    const renamed = /** @type {CSSToken} */ ([...token]);
    renamed[1] = lowered + text.slice(name.length);
    if (renamed[0] === TokenType.Function) renamed[4] = { value: lowered };
    (edits ??= []).push({ start: index, end: index + 1, tokens: [renamed] });
  }
  if (edits !== undefined) buffer.replaceRanges(edits);
}
