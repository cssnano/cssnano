import cssnanoUtils from '#utils';
import { angleUnits, parseMath, timeUnits } from './mathType.js';
import { isDimension, isFunction, isNumber, name } from './tokenize.js';

const { asciiLowerCase, mathFunctions } = cssnanoUtils;

/** @typedef {'time' | 'angle' | 'length' | 'number' | `dimension:${string}` | null} Dimension */
/** @typedef {{isMath: boolean, dimension: Dimension, isNonNegative: boolean}} TimeClassification */

/** @param {import('./tokenize.js').Term} node @return {Dimension} */
function directDimension(node) {
  if (isDimension(node)) {
    const { unit } = /** @type {{unit: string}} */ (node.tokens[0][4]);
    const normalizedUnit = asciiLowerCase(unit);
    if (timeUnits.has(normalizedUnit)) return 'time';
    if (angleUnits.has(normalizedUnit)) return 'angle';
    return `dimension:${normalizedUnit}`;
  }
  return isNumber(node) ? 'number' : null;
}

/** @param {import('./tokenize.js').Term} node @return {TimeClassification} */
export default function classifyTime(node) {
  const direct = directDimension(node);
  if (direct !== null) {
    if (direct !== 'time') {
      return { isMath: false, dimension: direct, isNonNegative: false };
    }
    const { value, signCharacter } =
      /** @type {{value: number, signCharacter?: string}} */ (
        node.tokens[0][4]
      );
    return {
      isMath: false,
      dimension: direct,
      isNonNegative: signCharacter !== '-' && value >= 0,
    };
  }

  const isMath = isFunction(node) && mathFunctions.has(name(node));
  const dimension = /** @type {Dimension} */ (
    isMath ? parseMath(node.tokens) : null
  );
  return {
    isMath,
    dimension,
    isNonNegative: dimension === 'time',
  };
}
