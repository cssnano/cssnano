import { textEndsInHexEscape } from '../../values/touchingTokens.js';

/**
 * The space after a component. A hex escape takes in one space, so an open one
 * needs a space of its own.
 *
 * @param {string} text
 */
const separatorAfter = (text) => (textEndsInHexEscape(text) ? '  ' : ' ');

/**
 * The components of a value, in the order given, as one text.
 *
 * @param {readonly string[]} texts
 * @return {string}
 */
export function componentsText(texts) {
  // The four sides of an empty value are one missing text, written as nothing.
  let joined = texts[0] ?? '';
  for (let index = 1; index < texts.length; index++) {
    joined += separatorAfter(texts[index - 1]) + texts[index];
  }
  return joined;
}

/**
 * `componentsText` for two components, without an array.
 *
 * @param {string} first
 * @param {string} second
 * @return {string}
 */
export function componentPairText(first, second) {
  return first + separatorAfter(first) + second;
}
