import { tryMinifyColor } from './minifyColor.js';
import cssnanoUtils from '#utils';
import { supportsAll, targetsAreUnknown } from '#utils/browser-support';
import colorPropertiesData from './data/colorProperties.json' with { type: 'json' };
import { hash, ident } from '../../values/tokenConstructors.js';

/** @import {CSSToken} from '@csstools/css-tokenizer' */
const {
  asciiLowerCase,
  decoded,
  isHexColorDigits,
  mathFunctions,
  tokens,
  TokenType,
  tokenEnd,
  tokenStart,
} = cssnanoUtils;

const colorProperties = new Set(colorPropertiesData);
const colorFunctionRegex = /^(?:rgb|hsl)a?$|^hwb$/v;
const hueFunctionRegex = /^hsla?$|^hwb$/v;
const mixingFunctionRegex = /^color-mix$|-gradient$/v;

/**
 * The tokens that spell a minified color: a hash, an identifier, or the
 * tokens of a function form.
 *
 * @param {string} out the minified color
 * @return {CSSToken[]}
 */
function colorTokens(out) {
  if (out.charCodeAt(0) === 0x23) return [hash(out.slice(1))];
  if (!out.includes('(')) return [ident(out)];
  return tokens(out);
}

/**
 * Whether an identifier that starts with an escape directly follows the
 * token, so the two belong together. Hacks such as `\9` and `\0` are the
 * motivating case, but any escaped identifier stops minification, because a
 * browser may read the pair as a different value.
 *
 * @param {readonly CSSToken[]} input
 * @param {number} index
 * @return {boolean}
 */
function hasHackSuffix(input, index) {
  const next = input[index + 1];
  return (
    next !== undefined &&
    next[0] === TokenType.Ident &&
    tokenEnd(input[index]) === tokenStart(next) &&
    next[1].charCodeAt(0) === 0x5c
  );
}

/**
 * Whether a function mixes its colors in `hsl` or `hwb`, as in
 * `color-mix(in hsl, …)`. The interpolation method stands before the first
 * comma.
 *
 * @param {readonly CSSToken[]} input
 * @param {number} index the function token
 * @param {number} closeIndex its `)`
 * @return {boolean}
 */
function mixesInHslOrHwb(input, index, closeIndex) {
  let afterIn = false;
  for (let i = index + 1; i < closeIndex; i++) {
    const t = input[i];
    if (t[0] === TokenType.Comma) return false;
    if (t[0] !== TokenType.Ident) continue;
    const word = asciiLowerCase(decoded(t));
    if (afterIn) return hueFunctionRegex.test(word);
    afterIn = word === 'in';
  }
  return false;
}

/**
 * The edit that replaces a color function, from its name to its `)`, with
 * the minified color. Undefined when colordx keeps the function as it is, or
 * when a component is `none`: a missing component takes the value of the
 * other color in a mix, a gradient or a transition, and no shorter form can
 * express that.
 *
 * @param {readonly CSSToken[]} input
 * @param {number} index the function token
 * @param {number} closeIndex its `)`
 * @param {Options} options
 * @return {import('../../values/valueBuffer.js').TokenEdit | undefined}
 */
function functionEdit(input, index, closeIndex, options) {
  const t = input[index];
  let body = '';
  for (let i = index + 1; i <= closeIndex; i++) {
    const part = input[i];
    if (part[0] === TokenType.Ident && asciiLowerCase(decoded(part)) === 'none')
      return;
    body += part[1];
  }
  const out = tryMinifyColor(asciiLowerCase(decoded(t)) + '(' + body, options);
  if (out === undefined || out === t[1] + body) return;
  return { start: index, end: closeIndex + 1, tokens: colorTokens(out) };
}

/**
 * The edit that replaces an identifier or a hash with a shorter color, or
 * undefined when the token is no color or cannot get shorter.
 *
 * @param {readonly CSSToken[]} input
 * @param {number} index
 * @param {Options} options
 * @return {import('../../values/valueBuffer.js').TokenEdit | undefined}
 */
function identEdit(input, index, options) {
  const t = input[index];
  const dec = decoded(t);
  const isHash = t[0] === TokenType.Hash;
  if (isHash ? !isHexColorDigits(dec) : dec.startsWith('#')) return;
  const out = tryMinifyColor(isHash ? '#' + dec : dec, options);
  if (out === undefined || out === t[1] || out.length > t[1].length) return;
  return { start: index, end: index + 1, tokens: colorTokens(out) };
}

/**
 * The token edits that replace each color the value holds with its minified
 * form. Undefined when the buffer's tokens are unbalanced.
 *
 * @param {import('../../values/valueBuffer.js').ValueBuffer} buffer
 * @param {Options} options
 * @return {import('../../values/valueBuffer.js').TokenEdit[] | undefined}
 */
function transform(buffer, options) {
  const structure = buffer.structure();
  if (!structure) {
    return;
  }
  const input = structure.tokens;
  /** @type {import('../../values/valueBuffer.js').TokenEdit[] | undefined} */
  let edits;
  // The end of the enclosing function that mixes in `hsl` or `hwb`. There a
  // gray hsl() or hwb() color still gives its hue to the mix, and any other
  // notation of it has none.
  let hueMixEnd = -1;
  for (let i = 0; i < input.length; i++) {
    const t = input[i];
    if (t[0] === TokenType.Function) {
      const closeIndex = structure.endForOpening(i);
      if (closeIndex === undefined) {
        continue;
      }
      const name = asciiLowerCase(decoded(t));
      if (name === 'url' || mathFunctions.has(name)) {
        i = closeIndex;
        continue;
      }
      if (colorFunctionRegex.test(name)) {
        const keepsHue = i < hueMixEnd && hueFunctionRegex.test(name);
        const edit =
          keepsHue || hasHackSuffix(input, closeIndex)
            ? undefined
            : functionEdit(input, i, closeIndex, options);
        if (edit) (edits ??= []).push(edit);
        i = closeIndex;
      } else if (
        i > hueMixEnd &&
        mixingFunctionRegex.test(name) &&
        mixesInHslOrHwb(input, i, closeIndex)
      ) {
        hueMixEnd = closeIndex;
      }
    } else if (t[0] === TokenType.Ident || t[0] === TokenType.Hash) {
      const edit = identEdit(input, i, options);
      if (edit) (edits ??= []).push(edit);
    }
  }
  return edits;
}

/**
 * @param {Options} options
 * @param {readonly string[]} browsers
 * @return {Options}
 */
function addPluginDefaults(options, browsers) {
  const defaults = {
    // Unknown targets keep rgba(), which every browser reads. Targets older
    // than IE 11 are unsupported, so the IE 8 and 9 click bug is not checked.
    transparent: !targetsAreUnknown(browsers),
    // Does the browser support 4 & 8 character hex notation
    alphaHex: supportsAll(browsers, 'css-rrggbbaa'),
    name: true,
  };
  return { ...defaults, ...options };
}

/**
 * @typedef {object} MinifyColorOptions
 * @property {boolean} [hex] Allows hexadecimal output, such as `#f00`. (default: true)
 * @property {boolean} [alphaHex] Allows 4 and 8 digit hexadecimal output for translucent colors. (default: whether the browser targets support it)
 * @property {boolean} [rgb] Allows `rgb()` and `rgba()` output. (default: true)
 * @property {boolean} [hsl] Allows `hsl()` and `hsla()` output. (default: true)
 * @property {boolean} [name] Allows named colors, such as `red`. (default: true)
 * @property {boolean} [transparent] Allows the `transparent` keyword for a fully transparent color. Unknown browser targets keep `rgba()`. (default: whether the browser targets know `transparent`)
 * @property {boolean} [transformCustomProperties] Minifies colors inside custom property values (`--*`). (default: false)
 */

/**
 * @typedef {MinifyColorOptions} Options
 */

/**
 * Whether colormin reads the value of a property: a color property or a custom
 * property.
 *
 * @param {string} property
 * @return {boolean}
 */
function readsProperty(property) {
  if (property === '') return false;
  const lowerProp = asciiLowerCase(property);
  if (lowerProp.startsWith('--')) return true;
  const unprefixed = lowerProp.replace(/^-\w+-/v, '');
  return (
    (colorProperties.has(lowerProp) || colorProperties.has(unprefixed)) &&
    lowerProp !== '-webkit-tap-highlight-color'
  );
}

/**
 * Compiles the supported color forms for the browser targets.
 *
 * @param {Options} config
 * @param {readonly string[] | undefined} browsers
 * @return {import('../../run/host.js').Stage}
 */
function compileColormin(config, browsers) {
  const options = addPluginDefaults(
    config,
    /** @type {readonly string[]} */ (browsers)
  );
  /** @type {import('../../run/host.js').Reducer} */
  const reduce = (buffer) => {
    const edits = transform(buffer, options);
    if (edits) buffer.replaceRanges(edits);
  };
  return {
    forProperty: (property) => (readsProperty(property) ? reduce : null),
    customProperties: config.transformCustomProperties,
  };
}

/** @satisfies {import('../../run/host.js').StageEntry} */
const colormin = { create: compileColormin };

export { colormin as default };
