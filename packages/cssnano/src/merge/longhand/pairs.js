import { componentPairText } from './writeComponents.js';

/**
 * An axis shorthand takes a start and an end; a lone value sets both.
 *
 * @param {string[]} s
 * @return {string[]}
 */
export function parsePair(s) {
  return [s[0], s[1] || s[0]];
}

/**
 * @param {string[]} v
 * @return {string}
 */
export function minifyPair(v) {
  const [start, end] = parsePair(v);
  return start === end ? start : componentPairText(start, end);
}
