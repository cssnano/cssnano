import cssnanoUtils from '#utils';

const { calcSumFunctions, mathFunctions } = cssnanoUtils;

/** @typedef {{percent: boolean, length: boolean}} KeptZeroUnits */

/* Every math function qualifies because `calc(0%)` and `calc(0)` differ in
 * type; the rest are listed per grammar, e.g. conic-gradient stops take an
 * <angle-percentage>, which no unitless zero represents, while linear-gradient
 * stops take a <length-percentage>, which it does. */
const keepsBoth = [
  ...mathFunctions.keys(),
  ...calcSumFunctions,
  'anchor',
  'anchor-size',
  'contrast-color',
  'view',
  'color-mix',
  'hsl',
  'hsla',
  'hwb',
  'linear',
  'conic-gradient',
  'repeating-conic-gradient',
  'cross-fade',
  'rgb',
  'rgba',
  'oklch',
  'oklab',
  'lab',
  'lch',
  'color',
  'palette-mix',
  // These take numbers or angles, so neither a zero length nor percentage fits.
  'rotate',
  'rotatex',
  'rotatey',
  'rotatez',
  'rotate3d',
  'skew',
  'skewx',
  'skewy',
  'matrix',
  'matrix3d',
  'cubic-bezier',
  'steps',
  'hue-rotate',
];

// These take a <number> or a <percentage>, so `0%` can become `0`.
const keepsLength = [
  'scale',
  'scalex',
  'scaley',
  'scalez',
  'scale3d',
  'brightness',
  'contrast',
  'grayscale',
  'invert',
  'opacity',
  'saturate',
  'sepia',
];

// These take a <length> but no <percentage>, so `0px` can become `0`.
const keepsPercent = ['blur', 'drop-shadow', 'perspective', 'translatez'];

/**
 * The functions in which a zero cannot lose its unit, by lowercased name
 * without a vendor prefix, and the kinds of unit each one keeps.
 *
 * @type {ReadonlyMap<string, KeptZeroUnits>}
 */
export const zeroUnitsKeptIn = new Map([
  ...keepsBoth.map((name) => entry(name, true, true)),
  ...keepsLength.map((name) => entry(name, false, true)),
  ...keepsPercent.map((name) => entry(name, true, false)),
]);

/**
 * @param {string} name
 * @param {boolean} percent
 * @param {boolean} length
 * @return {[string, KeptZeroUnits]}
 */
function entry(name, percent, length) {
  return [name, { percent, length }];
}
