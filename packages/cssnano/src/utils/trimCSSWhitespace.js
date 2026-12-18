import isCSSWhitespace from './isCSSWhitespace.js';

/**
 * Trim CSS whitespace only; String.prototype.trim also removes characters
 * such as U+00A0 that are part of the value.
 *
 * @param {string} value
 * @return {string}
 */
export default function trimCSSWhitespace(value) {
  let start = 0;
  let end = value.length;
  while (start < end && isCSSWhitespace(value.charCodeAt(start))) start++;
  while (end > start && isCSSWhitespace(value.charCodeAt(end - 1))) end--;
  return value.slice(start, end);
}
