import data from './data/longhands.json' with { type: 'json' };

/**
 * The shorthand structure and keyword sets the transforms rely on, derived from
 * the specifications by `script/acquire.js`. The generated file is JSON, so
 * shorthands and initialValues deserialize as plain objects; wrap entries in
 * Map() to enable safe .get() lookup of property names from the stylesheet.
 */
const shorthands = new Map(Object.entries(data.shorthands));
const initialValues = new Map(Object.entries(data.initialValues));

/**
 * The slots a merge fills, in grammar order. For what a shorthand overwrites,
 * use `longhandsOf` in `propertyTable.js`.
 *
 * @param {string} name
 * @return {string[]}
 */
function shorthand(name) {
  const definition = shorthands.get(name);

  if (!definition) {
    throw new Error(`${name} is not a shorthand the generated data covers`);
  }

  return definition.longhands;
}

export const sides = data.sides;
/**
 * The groups of box properties: a physical shorthand and two axis shorthands
 * that set a flow-relative start and end.
 *
 * @type {Map<string, {
 *   axisShorthands: string[],
 *   grammar: {auto: boolean, percentage: boolean, negative: boolean}
 * }>}
 */
export const boxGroups = new Map(Object.entries(data.boxGroups));
const borderComponents = data.borderComponents;
const borderProperties = new Set(data.borderProperties);
const flowRelativeBorderProperties = new Set(data.flowRelativeBorderProperties);
export const cssWideKeywords = new Set(data.cssWideKeywords);
export const lineStyles = new Set(data.lineStyles);
export const lineWidthKeywords = new Set(data.lineWidthKeywords);
export const namedColors = new Set(data.namedColors);
export const colorFunctions = new Set(data.colorFunctions);
export { shorthand };
export { initialValues };
export default {
  sides,
  boxGroups,
  borderComponents,
  shorthand,
  initialValues,
  borderProperties,
  flowRelativeBorderProperties,
  cssWideKeywords,
  lineStyles,
  lineWidthKeywords,
  namedColors,
  colorFunctions,
};
