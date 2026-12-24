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
 * Properties a shorthand resets by a sentence in the spec's prose only, which
 * webref leaves out.
 * https://drafts.csswg.org/css-multicol-2/#propdef-columns
 *
 * @type {Map<string, string[]>}
 */
const ADDED_RESETS = new Map([['columns', ['column-wrap']]]);

/**
 * Adds the resets webref leaves out. Throws once webref lists one, so that its
 * correction is removed.
 *
 * @template {{ name: string, resetLonghands?: string[] }} T
 * @param {T[]} properties
 * @return {T[]}
 */
export function addMissingResets(properties) {
  const pending = new Set(ADDED_RESETS.keys());

  const corrected = properties.map((property) => {
    const { name, resetLonghands = [] } = property;
    const added = ADDED_RESETS.get(name);
    if (added?.every((reset) => !resetLonghands.includes(reset))) {
      pending.delete(name);
      return { ...property, resetLonghands: [...resetLonghands, ...added] };
    }
    return property;
  });

  assertNonePending(pending);
  return corrected;
}

/**
 * @param {Set<string>} pending the properties whose error webref no longer has
 * @return {void}
 */
function assertNonePending(pending) {
  if (pending.size > 0) {
    throw new Error(
      `webref changed ${[...pending].join(', ')}; review webrefCorrections.js`
    );
  }
}

/**
 * Corrects the properties that css-spatial-1 adds or extends. Throws once
 * webref no longer has an error, so that its correction is removed.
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

  assertNonePending(pending);
  return corrected;
}
