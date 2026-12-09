import { colorFunctions } from '../../../ir/spec.js';
import {
  isFunction,
  isHash,
  isIdent,
  reservedIdentKeywords,
} from './tokenize.js';

/**
 * Whether a term is a CSS color value: hex hash, spec-defined color function
 * (with no prefixed spellings), or non-reserved keyword excluding `none` and
 * `auto`.
 *
 * @param {import('./tokenize.js').Term} term
 * @param {string} lower
 * @return {boolean}
 */
export default function isColor(term, lower) {
  if (isHash(term)) return true;
  if (isFunction(term)) {
    return colorFunctions.has(lower);
  }
  if (isIdent(term)) {
    return (
      lower !== 'none' && lower !== 'auto' && !reservedIdentKeywords.has(lower)
    );
  }
  return false;
}
