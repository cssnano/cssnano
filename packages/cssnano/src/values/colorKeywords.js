import { namedColors } from '../ir/spec.js';
import { systemColors } from './systemColors.js';

/** The color identifiers: named colors, system colors, and `currentcolor`. */
const colorKeywords = new Set([
  ...namedColors,
  ...systemColors,
  'currentcolor',
]);

/**
 * @param {string} lower an ASCII-lowercased identifier
 * @return {boolean} whether the identifier is a color keyword
 */
export function isColorKeyword(lower) {
  return colorKeywords.has(lower);
}
