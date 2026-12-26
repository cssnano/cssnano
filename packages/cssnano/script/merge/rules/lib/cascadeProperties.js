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
 * Whether the value is `revert-rule`, on its own or as the fallback of a
 * `var()` whose property the generated stylesheets never set.
 *
 * @param {string} value
 * @return {boolean}
 */
function rollsBack(value) {
  return /^(?:revert-rule|var\(--u,\s*revert-rule\))$/iv.test(value.trim());
}

/**
 * The value that the last of the cascade-ordered writes of one slot gives. A
 * `revert-rule` winner takes every declaration of its rule out of the cascade
 * (CSS Cascading and Inheritance 5).
 *
 * @param {{declaration: CascadedDeclaration, value: string}[]} writes
 * @return {string | undefined}
 */
function winningValue(writes) {
  const absent = new Set();
  for (let index = writes.length - 1; index >= 0; index--) {
    const { declaration, value } = writes[index];
    if (absent.has(declaration.rule)) continue;
    if (!rollsBack(declaration.value)) return value;
    absent.add(declaration.rule);
  }
  return undefined;
}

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
  const writes = applied.flatMap((declaration) => {
    const value = declaration.value.toLowerCase();
    return declaration.prop.toLowerCase() === 'direction' &&
      (value === 'ltr' || value === 'rtl' || rollsBack(value))
      ? [{ declaration, value }]
      : [];
  });
  return (
    /** @type {'ltr' | 'rtl'} */ (
      winningValue(writes) ?? environment.direction ?? 'ltr'
    )
  );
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
  /** @type {Map<string, {declaration: CascadedDeclaration, value: string}[]>} */
  const writes = new Map();
  for (const declaration of applied) {
    for (const [slot, value] of valuesBySlot(declaration, direction)) {
      const earlier = writes.get(slot);
      if (earlier) earlier.push({ declaration, value });
      else writes.set(slot, [{ declaration, value }]);
    }
  }
  /** @type {Record<string, string>} */
  const style = {};
  for (const [slot, history] of writes) {
    const value = winningValue(history);
    if (value !== undefined) style[slot] = value;
  }
  return style;
}

/**
 * The slots a declaration sets, each with the value it gets.
 *
 * @param {CascadedDeclaration} declaration
 * @param {'ltr' | 'rtl'} direction
 * @return {[string, string][]}
 */
function valuesBySlot(declaration, direction) {
  const name = declaration.prop.toLowerCase();
  if (name === 'margin') {
    return Object.entries(marginSides(declaration.value));
  }
  const value = name === 'all' ? `all:${declaration.value}` : declaration.value;
  return slotsOf(declaration, direction).map((slot) => [slot, value]);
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
