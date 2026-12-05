import bugData from './data/bugs.json' with { type: 'json' };
import { targetsAreUnknown } from './browserSupport.js';

/**
 * Spelled out rather than derived from bugs.json, because the published
 * declarations cannot import the JSON file. The annotation on `bugs` fails
 * the type check when a key here has no entry in bugs.json.
 * @typedef {'media-all-ie11' | 'ie-zero-unit-retention' | 'unicode-range-lowercase-u'} BugKey
 */

/** @type {Readonly<Record<BugKey, {browsers: string[]}>>} */
const bugs = bugData;

/** @type {Map<string, Set<string>>} */
const affectedByBug = new Map(
  Object.entries(bugs).map(([key, bug]) => [key, new Set(bug.browsers)])
);

/**
 * @template T
 * @param {Map<string, T>} entries
 * @param {BugKey} bug
 * @return {T}
 */
function entryFor(entries, bug) {
  const entry = entries.get(bug);
  if (entry === undefined) {
    throw new RangeError(`Unknown browser bug key: ${bug}`);
  }
  return entry;
}

/**
 * Whether at least one target has the bug. The browsers come from bugs.json,
 * which lists each bug's affected browser entries. An empty list means the
 * targets are unknown, so they may have any bug.
 * @param {readonly string[]} targets browserslist entries such as "ie 11"
 * @param {BugKey} bug
 * @return {boolean}
 */
export function anyAffected(targets, bug) {
  const affected = entryFor(affectedByBug, bug);
  if (targetsAreUnknown(targets)) return true;
  for (const target of targets) {
    if (affected.has(target)) return true;
  }
  return false;
}
