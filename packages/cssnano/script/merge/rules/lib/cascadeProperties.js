/** @import {CascadedDeclaration, Environment} from './cascadeOracle.js' */

// The writing-mode and property tables the cascade oracle reads its element styles from.

// The longhands each generated property sets, in a horizontal writing mode.
// This table is the oracle, so it is written from CSS Box Model, Backgrounds
// and Logical Properties rather than taken from the plugin's property data.
/** @type {Record<string, (direction: 'ltr' | 'rtl') => string[]>} */
const longhandsOf = {
  color: () => ['color'],
  top: () => ['top'],
  direction: () => ['direction'],
  margin: () => ['margin-top', 'margin-right', 'margin-bottom', 'margin-left'],
  'margin-top': () => ['margin-top'],
  'margin-left': () => ['margin-left'],
  'margin-block-start': () => ['margin-top'],
  'margin-inline': () => ['margin-left', 'margin-right'],
  'margin-inline-start': (direction) => [
    direction === 'rtl' ? 'margin-right' : 'margin-left',
  ],
  background: () => ['background-color', 'background-image'],
  'background-color': () => ['background-color'],
};

// `all` resets every property except `direction`, `unicode-bidi` and custom
// properties (CSS Cascading and Inheritance 4).
const resetByAll = [
  ...new Set(
    Object.values(longhandsOf).flatMap((longhands) => longhands('ltr'))
  ),
]
  .filter((name) => name !== 'direction')
  .toSorted();

/**
 * @param {CascadedDeclaration} declaration
 * @param {'ltr' | 'rtl'} direction
 * @return {string[]}
 */
function slotsOf(declaration, direction) {
  if (declaration.prop.startsWith('--')) return [declaration.prop];
  const name = declaration.prop.toLowerCase();
  if (name === 'all') return resetByAll;
  const longhands = longhandsOf[name];
  if (!longhands)
    throw new Error(`property outside the generated grammar: ${name}`);
  return longhands(direction);
}

/**
 * Whether the cascade model writes this property. Other properties belong to
 * the family evaluators, which the composed oracle runs alongside it.
 *
 * @param {string} prop
 * @return {boolean}
 */
export function ownsProperty(prop) {
  const name = prop.toLowerCase();
  return (
    name.startsWith('--') || name === 'all' || Object.hasOwn(longhandsOf, name)
  );
}

/**
 * The writing direction an element computes to: the last valid `direction`
 * declaration in cascade order, or the environment's direction.
 *
 * @param {CascadedDeclaration[]} applied
 * @param {Environment} environment
 * @return {'ltr' | 'rtl'}
 */
export function directionOf(applied, environment) {
  let direction = environment.direction ?? 'ltr';
  for (const declaration of applied) {
    const value = declaration.value.toLowerCase();
    if (
      declaration.prop.toLowerCase() === 'direction' &&
      (value === 'ltr' || value === 'rtl')
    ) {
      direction = value;
    }
  }
  return direction;
}

/**
 * The value of every slot that cascade-ordered declarations set.
 *
 * @param {CascadedDeclaration[]} applied
 * @param {Environment} environment
 * @return {Record<string, string>}
 */
export function styleOf(applied, environment) {
  const direction = directionOf(applied, environment);
  /** @type {Record<string, string>} */
  const style = {};
  for (const declaration of applied) {
    const name = declaration.prop.toLowerCase();
    if (name === 'margin') {
      Object.assign(style, marginSides(declaration.value));
      continue;
    }
    const value =
      name === 'all' ? `all:${declaration.value}` : declaration.value;
    for (const slot of slotsOf(declaration, direction)) style[slot] = value;
  }
  return style;
}

/**
 * The top, right, bottom and left margin of a `margin` value of one to four
 * lengths. A value outside that shape is not split: the sides are left unset.
 *
 * @param {string} value
 * @return {Record<string, string>}
 */
function marginSides(value) {
  const tokens = value.trim().split(/\s+/v);
  if (tokens.length > 4) return {};
  // With fewer than four values, the opposite sides share a value.
  const [top, right = top, bottom = top, left = right] = tokens;
  return {
    'margin-top': top,
    'margin-right': right,
    'margin-bottom': bottom,
    'margin-left': left,
  };
}
