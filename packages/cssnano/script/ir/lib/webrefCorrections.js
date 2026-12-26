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
 * Longhands which webref leaves out of their shorthand.
 * https://drafts.csswg.org/css-spatial-1/#inset-shorthand
 * https://drafts.csswg.org/css-spatial-1/#z-alignment
 * https://drafts.csswg.org/css-inline-3/#propdef-text-box
 * https://drafts.csswg.org/scroll-animations-1/#propdef-view-timeline
 * https://drafts.csswg.org/animation-triggers-1/#propdef-event-trigger
 * https://drafts.csswg.org/css-text-4/#propdef-white-space
 *
 * @type {Map<string, string[]>}
 */
const ADDED_LONGHANDS = new Map([
  ['event-trigger', ['event-trigger-name', 'event-trigger-source']],
  ['inset', ['inset-back', 'inset-front']],
  ['place-items', ['z-align-items']],
  ['place-self', ['z-align-self']],
  ['text-box', ['text-box-trim', 'text-box-edge']],
  ['view-timeline', ['view-timeline-inset']],
  ['white-space', ['white-space-trim']],
]);

/**
 * Throws once webref no longer has an error, so that its correction is removed.
 *
 * @param {WebrefProperty[]} properties
 * @return {WebrefProperty[]}
 */
export function correctProperties(properties) {
  const pending = new Set([...ALIASES.keys(), ...ADDED_LONGHANDS.keys()]);

  const corrected = properties.map((property) => {
    const { name, longhands = [] } = property;
    const legacyAliasOf = ALIASES.get(name);
    if (legacyAliasOf !== undefined && longhands.join(' ') === 'top') {
      pending.delete(name);
      return { ...property, longhands: undefined, legacyAliasOf };
    }
    const added = ADDED_LONGHANDS.get(name);
    if (added?.every((longhand) => !longhands.includes(longhand))) {
      pending.delete(name);
      return { ...property, longhands: [...longhands, ...added] };
    }
    return property;
  });

  if (pending.size > 0) {
    throw new Error(
      `webref changed ${[...pending].join(', ')}; review webrefCorrections.js`
    );
  }
  return corrected;
}
