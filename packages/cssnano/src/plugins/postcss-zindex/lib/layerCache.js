/** @constructor */
class LayerCache {
  #values;
  constructor() {
    this.#values = new Map();
  }
  /**
   * @param {number} startIndex
   * @return {void}
   */
  optimizeValues(startIndex) {
    const sortedValues = Array.from(this.#values.keys()).toSorted(ascending);
    for (let i = 0; i < sortedValues.length; i++) {
      this.#values.set(sortedValues[i], i + startIndex);
    }
  }
  /**
   * @param {string} value
   * @return {void}
   */
  addValue(value) {
    const parsedValue = parseValue(value);

    // pass only valid values
    if (!parsedValue || parsedValue < 0) {
      return;
    }

    this.#values.set(parsedValue, parsedValue);
  }
  /**
   * @param {string} value
   * @return {string}
   */
  getValue(value) {
    const parsedValue = parseValue(value);

    return this.#values.get(parsedValue) || value;
  }
}

/**
 * @param {number} a
 * @param {number} b
 * @return {number}
 */
function ascending(a, b) {
  return a - b;
}
export default LayerCache;

/**
 * The integer a z-index value spells, or NaN when it does not spell one.
 * `parseInt` would read `5.5`, `1e2` and `5px` as 5, 1 and 5, rebasing a
 * value that is not a valid z-index into a valid one.
 *
 * @param {string} value
 * @return {number}
 */
function parseValue(value) {
  if (!/^\+?\d+$/v.test(value)) {
    return Number.NaN;
  }
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) ? parsed : Number.NaN;
}
