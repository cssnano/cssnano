import cssnanoUtils from '#utils';
import { colorFunctions } from '../../../ir/spec.js';
import { isColorKeyword } from '../../../values/colorKeywords.js';
import { isFunction, isHash, isIdent } from './tokenize.js';

const { decoded, isHexColorDigits } = cssnanoUtils;

/**
 * Whether a term is a CSS color: a valid hex hash, a spec-defined color
 * function (with no prefixed spellings), or a color keyword. Any other word
 * or hash is not a color, so a value that names one is left as written.
 *
 * @param {import('./tokenize.js').Term} term
 * @param {string} lower
 * @return {boolean}
 */
export default function isColor(term, lower) {
  if (isHash(term)) return isHexColorDigits(decoded(term.tokens[0]));
  if (isFunction(term)) return colorFunctions.has(lower);
  if (isIdent(term)) return isColorKeyword(lower);
  return false;
}
