import {
  parseHslString,
  parseHwbString,
  parseOklabString,
  parseOklchString,
  parseRgbString,
  parseSrgbColorString,
} from '@colordx/core/fn';
import cssnanoUtils from '#utils';
import { opensCustomPropertyVar } from './isCustomProp.js';
import { isOneFunction } from './mathType.js';
import { colorFunctions } from '../../ir/spec.js';

/** @import {CSSToken} from '@csstools/css-tokenizer' */

const { asciiLowerCase, decoded, skipTrivia } = cssnanoUtils;

/* The standalone parsers, as the colordx plugins that read more notations
 * register for the whole process and would change what colormin converts. */
const parsers = new Map([
  ['rgb', parseRgbString],
  ['rgba', parseRgbString],
  ['hsl', parseHslString],
  ['hsla', parseHslString],
  ['hwb', parseHwbString],
  ['oklab', parseOklabString],
  ['oklch', parseOklchString],
  ['color', parseSrgbColorString],
]);

/**
 * Whether a component is one color function that colordx can parse. A browser
 * drops a whole shorthand that holds an invalid color, so any other notation
 * fails closed. A `var()` of a custom property is accepted, as the browser
 * checks the arguments only after substitution.
 *
 * Color functions have no prefixed spellings, so the name is compared as
 * written: `-webkit-rgb()` is none.
 *
 * @param {string} text the component's text
 * @param {readonly CSSToken[] | undefined} tokens
 * @param {number} start
 * @param {number} end
 * @return {boolean}
 */
export function isColorFunction(text, tokens, start, end) {
  if (tokens === undefined) return false;
  const index = skipTrivia(tokens, start, end);
  if (index === end || !isOneFunction(tokens, index, end)) return false;
  const name = asciiLowerCase(decoded(tokens[index]));
  if (!colorFunctions.has(name)) return false;
  if (opensCustomPropertyVar(tokens, index, end)) return true;
  const parse = parsers.get(name);
  return parse !== undefined && parse(text) !== null;
}
