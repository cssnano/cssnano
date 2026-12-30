import { expandFourSides, fourSideCount } from './parseTrbl.js';
import { componentsText } from './writeComponents.js';

/**
 * @param {string[]} v
 * @return {string}
 */
export default (v) => {
  const value = expandFourSides(v);
  return componentsText(value.slice(0, fourSideCount(value)));
};
