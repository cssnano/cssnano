import { REFERENCE } from '../../../../../util/webref/webref.js';

/**
 * Corrects the property relations that `@webref/css` gets wrong or leaves out.
 *
 * @typedef {import('./webrefProperties.js').WebrefProperty} WebrefProperty
 */

/**
 * Legacy name aliases, which webref lists as shorthands of `top`.
 * https://drafts.csswg.org/css-spatial-1/#inset-aliasing
 *
 * @type {Map<string, string>}
 */
const ALIASES = new Map([
  ['inset-top', 'top'],
  ['inset-right', 'right'],
  ['inset-bottom', 'bottom'],
  ['inset-left', 'left'],
]);

/**
 * Longhands a shorthand resets, which only the prose of its specification says.
 * The `page-break-*` properties are legacy shorthands, not aliases, because
 * their values differ from those of `break-*`.
 * https://drafts.csswg.org/css-multicol-2/#propdef-columns
 * https://drafts.csswg.org/css-break/#page-break-properties
 *
 * @type {Map<string, string[]>}
 */
const ADDED_RESETS = new Map([
  ['columns', ['column-wrap']],
  ['page-break-after', ['break-after']],
  ['page-break-before', ['break-before']],
  ['page-break-inside', ['break-inside']],
]);

/**
 * The longhands and resets webref lists for a property.
 *
 * @param {WebrefProperty | undefined} property
 * @return {string[]}
 */
const listedBy = (property) => [
  ...(property?.longhands ?? []),
  ...(property?.resetLonghands ?? []),
];

/**
 * The longhands that a shorthand's grammar names as `<'property'>` but webref
 * does not list. A reference counts when no shorthand writes it and it is not a
 * logical counterpart of what the shorthand writes. A property with no listed
 * longhand must name two, or it only borrows a value.
 *
 * @param {WebrefProperty[]} properties
 * @return {Map<string, string[]>}
 */
export function referencedLonghands(properties) {
  const byName = new Map(
    properties.map((property) => [property.name, property])
  );
  const written = new Set(properties.flatMap(listedBy));

  /** @type {Map<string, string[]>} */
  const derived = new Map();
  for (const property of properties) {
    const listed = listedBy(property);
    const references = new Set(
      (property.syntax ?? '')
        .matchAll(REFERENCE)
        .map(([, reference]) => reference)
        .filter((reference) => reference !== undefined)
    );
    if (listed.length === 0 && references.size < 2) continue;
    const groups = new Set(
      listed.map((name) => byName.get(name)?.logicalPropertyGroup)
    );
    groups.delete(undefined);
    const added = [...references].filter((name) => {
      const longhand = byName.get(name);
      return (
        longhand !== undefined &&
        listedBy(longhand).length === 0 &&
        !written.has(name) &&
        !groups.has(longhand.logicalPropertyGroup)
      );
    });
    if (added.length > 0) derived.set(property.name, added);
  }
  return derived;
}

/**
 * Throws once webref no longer has an error, so that its correction is removed.
 *
 * @param {WebrefProperty[]} properties
 * @return {WebrefProperty[]}
 */
export function correctProperties(properties) {
  const pending = new Set([...ALIASES.keys(), ...ADDED_RESETS.keys()]);
  const derived = referencedLonghands(properties);

  const corrected = properties.map((property) => {
    const { name, longhands = [], resetLonghands = [] } = property;
    const legacyAliasOf = ALIASES.get(name);
    if (legacyAliasOf !== undefined && longhands.join(' ') === 'top') {
      pending.delete(name);
      return { ...property, longhands: undefined, legacyAliasOf };
    }
    const referenced = derived.get(name);
    const extended =
      referenced === undefined
        ? property
        : { ...property, longhands: [...longhands, ...referenced] };
    const resets = ADDED_RESETS.get(name);
    const listed = new Set([...longhands, ...resetLonghands]);
    if (resets?.every((longhand) => !listed.has(longhand))) {
      pending.delete(name);
      return { ...extended, resetLonghands: [...resetLonghands, ...resets] };
    }
    return extended;
  });

  if (pending.size > 0) {
    throw new Error(
      `webref changed ${[...pending].join(', ')}; review webrefCorrections.js`
    );
  }
  return corrected;
}
