import { anyAffected } from '#utils/browser-bugs';
import { isCustomValueName } from '../../ir/keptComments.js';
import { hasContextBit, IN_KEYFRAMES, IN_PROPERTY } from '../../run/context.js';
import { findReplacements } from './lib/findReplacements.js';
import { integerOnly } from './lib/integerProperties.js';
import { stripVendorPrefix } from './lib/stripVendorPrefix.js';
import { containsUnicodeRange } from './lib/unicodeRange.js';
import { valuePositions } from './lib/zeroUnitPositions.js';
import zeroUnits from './data/zeroUnits.json' with { type: 'json' };

/** @import {Reducer, Stage, StageEntry} from '../../run/host.js' */
/** @import {ReplacementFlags} from './lib/findReplacements.js' */
/** @typedef {import('./lib/findReplacements.js').Options} Options */

const alphaProperties = new Set([
  'opacity',
  'shape-image-threshold',
  'fill-opacity',
  'stroke-opacity',
  'stop-opacity',
  'flood-opacity',
]);

/* Quirks mode reads a bare integer as a color in these properties only:
 * `border-color:1.0` is ignored, but `border-color:1` is a color. So their
 * numbers and the units of their zeros stay as written.
 * https://quirks.spec.whatwg.org/#the-hashless-hex-color-quirk */
const keptForQuirksMode = new Set([
  'background-color',
  'border-color',
  'border-top-color',
  'border-right-color',
  'border-bottom-color',
  'border-left-color',
  'color',
]);

/* The grammars list a percentage apart from a length or a number here, but
 * browsers take both spellings of zero, to the same effect. */
const sameZeroPercent = new Set([
  'gap',
  'row-gap',
  'column-gap',
  'grid-gap',
  'grid-row-gap',
  'grid-column-gap',
  'scale',
  'zoom',
  'text-decoration',
  'text-decoration-thickness',
]);

/* A number is a length in pixels here, so it also animates like one. */
const sameZeroLength = new Set([
  'stroke-width',
  'stroke-dasharray',
  'stroke-dashoffset',
]);

/* The data follows the grammars. The names added below are those where browsers
 * differ from the grammar, webref has none, or `0%` and `0` mean different
 * things. */
const keepsZeroPercent = new Set([
  ...new Set(zeroUnits.keepsZeroPercent).difference(sameZeroPercent),
  ...keptForQuirksMode,
  // The grammar allows a percentage, but Chromium rejects one.
  'column-width',
  'size',
  // IE's integer-only -ms-flex-order, which webref does not define.
  'flex-order',
  // The number-only -webkit-box-flex, for which webref has no grammar.
  'box-flex',
  // If the containing block's size depends on its content, 0% can behave as
  // auto or none, while 0 is a definite length.
  // https://www.w3.org/TR/css-sizing-3/#cyclic-percentage-contribution
  'flex-basis',
  'flex-basic',
  'flex-preferred-size',
  'width',
  'height',
  'inline-size',
  'block-size',
  'max-width',
  'max-height',
  'max-inline-size',
  'max-block-size',
  'logical-width',
  'logical-height',
  'max-logical-width',
  'max-logical-height',
  'grid',
  'grid-template',
  'grid-template-rows',
  'grid-template-columns',
  'grid-auto-rows',
  'grid-auto-columns',
  // IE's -ms-grid-rows and -ms-grid-columns, once unprefixed.
  'grid-rows',
  'grid-columns',
  'top',
  'right',
  'bottom',
  'left',
  'inset',
  'inset-block',
  'inset-inline',
  'inset-block-start',
  'inset-block-end',
  'inset-inline-start',
  'inset-inline-end',
  'inset-top',
  'inset-right',
  'inset-bottom',
  'inset-left',
  // Old Firefox spellings of the logical insets; the last two were -moz-.
  'offset-block-start',
  'offset-block-end',
  'offset-inline-start',
  'offset-inline-end',
  'offset-start',
  'offset-end',
  'descent-override',
  'ascent-override',
  'size-adjust',
  'line-gap-override',
  'subscript-position-override',
  'superscript-position-override',
  'subscript-size-override',
  'superscript-size-override',
]);

const keepsZeroLength = new Set([
  ...new Set(zeroUnits.keepsZeroLength).difference(sameZeroLength),
  ...keptForQuirksMode,
  // The grammar allows a length, but Chromium rejects the unitless 0.
  'overflow-clip-margin',
  // For flex-basis, webref allows a length that a unitless 0 is not.
  'flex-basis',
  'flex-basic',
  'flex-preferred-size',
  // IE's -ms-flex-order and -webkit-box-flex take no length.
  'flex-order',
  'box-flex',
]);

/**
 * @param {string} lowerCasedProp
 * @param {string} strippedProp
 * @param {number} context the context bits of the declaration
 * @param {boolean} supportsIE
 * @return {ReplacementFlags}
 */
function flagsOf(lowerCasedProp, strippedProp, context, supportsIE) {
  const isAtProperty =
    lowerCasedProp === 'initial-value' && hasContextBit(context, IN_PROPERTY);
  const isAlpha = alphaProperties.has(strippedProp);
  const inKeyframes = hasContextBit(context, IN_KEYFRAMES);

  return {
    keepZeroPercent:
      // An alpha value's percentage and number stand for each other.
      (!isAlpha && keepsZeroPercent.has(strippedProp)) ||
      (supportsIE && strippedProp === 'min-width') ||
      // Where the syntax takes no percentage, 0% is invalid and 0 may be valid.
      isAtProperty,
    keepZeroLength: keepsZeroLength.has(strippedProp) || isAtProperty,
    keepQuirksNumbers: keptForQuirksMode.has(strippedProp),
    valuePositions: valuePositions.get(strippedProp),
    clampAlpha: !inKeyframes,
    isAlpha,
    // The syntax of an @property may ask for an <integer>.
    integerOnly: integerOnly.has(strippedProp) || isAtProperty,
    isFont: strippedProp === 'font',
    isCustomValue: isCustomValueName(lowerCasedProp),
  };
}

/**
 * The stage for one run. It converts the lengths, times, angles and frequencies
 * of every property it does not skip, with the target support for IE zero units.
 *
 * @param {Options} options
 * @param {readonly string[] | undefined} browsers
 * @return {Stage}
 */
function compileConvertValues(options, browsers) {
  const supportsIE = anyAffected(
    /** @type {readonly string[]} */ (browsers),
    'ie-zero-unit-retention'
  );
  return {
    forProperty(property) {
      const lowerCasedProp = property.toLowerCase();
      const strippedProp = stripVendorPrefix(lowerCasedProp);
      if (strippedProp === 'unicode-range') return null;
      /** @type {Reducer} */
      const reduce = (buffer, context) => {
        // Before an edit the text is the source, so a digit check costs no
        // serialization; after one, the tokens hold the digits.
        if (!buffer.isEdited() && !/[0-9]/v.test(buffer.text())) return;
        const flags = flagsOf(
          lowerCasedProp,
          strippedProp,
          context,
          supportsIE
        );
        // A custom value may hold a `U+` range, which only `unicode-range`
        // reads as one token, so no edit is safe for it.
        if (flags.isCustomValue && containsUnicodeRange(buffer)) {
          return;
        }
        buffer.replaceRanges(findReplacements(buffer.tokens(), flags, options));
      };
      return reduce;
    },
    customProperties: options.transformCustomProperties,
  };
}

/** @satisfies {StageEntry} */
const convertValues = { create: compileConvertValues };

export { convertValues as default };
