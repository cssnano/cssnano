import { anyAffected } from '#utils/browser-bugs';
import {
  hasContextBit,
  IN_KEYFRAMES,
  IN_PROPERTY,
  PERCENTAGE_SYNTAX,
} from '../../run/context.js';
import { findReplacements, stripVendorPrefix } from './lib/findReplacements.js';
import { containsUnicodeRange } from './lib/unicodeRange.js';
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

const keepsZeroPercent = new Set([
  ...zeroUnits.keepsZeroPercent,
  // The grammar allows a percentage, but Chromium rejects one.
  'column-width',
  'columns',
  'size',
  // IE's integer-only -ms-flex-order, which webref does not define.
  'flex-order',
  // The number-only -webkit-box-flex, which webref does not define.
  'box-flex',
  // If the containing block's size depends on its content, 0% can behave as
  // auto or none, while 0 is a definite length.
  // https://www.w3.org/TR/css-sizing-3/#cyclic-percentage-contribution
  'line-height',
  'flex',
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
  'font-stretch',
  'font-width',
  'size-adjust',
  'line-gap-override',
  'text-size-adjust',
  'subscript-position-override',
  'superscript-position-override',
  'subscript-size-override',
  'superscript-size-override',
  // 0 is a <number> here, which does not interpolate with a percentage.
  'border-image',
  'border-image-width',
  'border-image-slice',
  'mask-box-image',
  'mask-box-image-width',
  'mask-box-image-slice',
  'mask-border',
  'mask-border-width',
  'mask-border-slice',
  'stroke-dasharray',
  'stroke-dashoffset',
  'stroke-width',
]);

const keepsZeroLength = new Set([
  ...zeroUnits.keepsZeroLength,
  // The grammar allows a length, but Chromium rejects the unitless 0.
  'overflow-clip-margin',
  'line-height',
  'flex',
  'flex-basis',
  'flex-basic',
  'flex-preferred-size',
  'columns',
  'flex-order',
  'box-flex',
]);

const takesOnlyIntegers = new Set([
  ...zeroUnits.integerOnly,
  // -ms-flex-order and -webkit-box-ordinal-group, which webref does not define.
  'flex-order',
  'box-ordinal-group',
]);

/**
 * @param {string} property the lowercased property, without a vendor prefix
 * @param {Options} opts
 * @return {boolean}
 */
function skipsTransformation(property, opts) {
  return (
    property === 'unicode-range' ||
    (property.startsWith('--') && !opts.transformCustomProperties)
  );
}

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
      keepsZeroPercent.has(strippedProp) ||
      (supportsIE && strippedProp === 'min-width') ||
      (isAtProperty && hasContextBit(context, PERCENTAGE_SYNTAX)),
    keepZeroLength: keepsZeroLength.has(strippedProp) || isAtProperty,
    clampAlpha: !inKeyframes,
    isAlpha,
    isInteger: takesOnlyIntegers.has(strippedProp),
    isFont: strippedProp === 'font',
    isCustomProperty: strippedProp.startsWith('--'),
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
      if (skipsTransformation(strippedProp, options)) return null;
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
        // A custom property may hold a `U+` range, which only `unicode-range`
        // reads as one token, so no edit is safe for it.
        if (flags.isCustomProperty && containsUnicodeRange(buffer)) {
          return;
        }
        buffer.replaceRanges(findReplacements(buffer.tokens(), flags, options));
      };
      return reduce;
    },
  };
}

/** @satisfies {StageEntry} */
const convertValues = { create: compileConvertValues };

export { convertValues as default };
