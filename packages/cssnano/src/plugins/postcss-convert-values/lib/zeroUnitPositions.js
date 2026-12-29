/*
 * The places where a zero loses its unit in only some arguments of a function,
 * or some values of a property. Elsewhere the grammar does not take the bare
 * zero's type, so dropping the unit could make an ignored declaration valid.
 */

/**
 * @typedef {object} ZeroUnitPositions
 * @property {'percentage' | 'length'} unit the kind of zero this is about
 * @property {number} from the first argument or value that can lose it
 * @property {number} to the one after the last
 * @property {string} [startsAt] a keyword of the first argument after which it
 *   can lose it too
 * @property {string} [stopsAt] a keyword of the first argument after which it
 *   cannot
 */

/** @type {ZeroUnitPositions} */
const radialGradient = {
  unit: 'percentage',
  // A circle's size takes only a length; the center and the stops take both.
  from: 1,
  to: Infinity,
  startsAt: 'at',
};

/**
 * By function name, lowercased and without a vendor prefix.
 *
 * @type {ReadonlyMap<string, ZeroUnitPositions>}
 */
export const argumentPositions = new Map([
  ['radial-gradient', radialGradient],
  ['repeating-radial-gradient', radialGradient],
  // The rounding takes only a length.
  ['polygon', { unit: 'percentage', from: 0, to: Infinity, stopsAt: 'round' }],
  // The depth takes only a length.
  ['translate3d', { unit: 'percentage', from: 0, to: 2 }],
  // The count is an integer; the tracks take lengths.
  ['repeat', { unit: 'length', from: 1, to: Infinity }],
]);

/** @type {ZeroUnitPositions} */
const firstTwoValues = { unit: 'percentage', from: 0, to: 2 };

/**
 * By property name, lowercased and without a vendor prefix.
 *
 * @type {ReadonlyMap<string, ZeroUnitPositions>}
 */
export const valuePositions = new Map([
  // The depth takes only a length.
  ['transform-origin', firstTwoValues],
  ['translate', firstTwoValues],
]);
