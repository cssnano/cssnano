import integerNames from '../data/integerOnly.json' with { type: 'json' };

/**
 * The properties and descriptors whose bare numbers must be integers, without a
 * vendor prefix.
 */
export const integerOnly = new Set([
  ...integerNames,
  // Prefixed properties that webref does not define: -ms-flex-order,
  // -webkit-box-ordinal-group, -ms-grid-column-span and -ms-grid-row-span.
  'flex-order',
  'box-ordinal-group',
  'grid-column-span',
  'grid-row-span',
  // Its first number may be any <number>, but its second must be an <integer>.
  'initial-letter',
]);
