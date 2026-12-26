import { declarationKeys } from '../../ir/declarationCache.js';
import { SHARING_WINDOW } from './sharedRuleGroup.js';

/** @import {DeclarationRecord} from '../../ir/declarationRecord.js' */
/** @import {RuleRecord} from '../../ir/ruleRecord.js' */
/** @import {BlockRecords} from '../../ir/blockRecords.js' */
/** @import {ArenaIndex} from '../../ir/blockRecord.js' */
/** @import RuleSequence from './ruleSequence.js' */

// The links from a group's last possible follower back to its pair's first
// rule, which `earliestPairReaching` walks to find each group a rewrite changes.
const PAIR_REACH = SHARING_WINDOW + 1;

/**
 * Keeps in `scratch` only the keys that `keySet` holds, compacting in place.
 *
 * @param {number[]} scratch
 * @param {ReadonlySet<number>} keySet
 * @return {void}
 */
function keepKeysIn(scratch, keySet) {
  let kept = 0;
  for (const key of scratch) {
    if (keySet.has(key)) scratch[kept++] = key;
  }
  scratch.length = kept;
}

/**
 * Appends to `scratch` the keys of `declarations` that `keySet` holds.
 *
 * @param {BlockRecords} records
 * @param {readonly ArenaIndex[]} declarations
 * @param {ReadonlySet<number>} keySet
 * @param {number[]} scratch
 * @return {void}
 */
function collectKeys(records, declarations, keySet, scratch) {
  for (const index of declarations) {
    const key = /** @type {DeclarationRecord} */ (records.entry(index)).id;
    if (keySet.has(key)) scratch.push(key);
  }
}

/**
 * Fills `scratch` with the keys that `link` shares with the rule before it, as
 * far as the rewrite can matter to an earlier pair. A join of two rules of one
 * selector gives `link` its declarations from `grownFrom` on, and lets a group
 * run on into the next rule. The sweep has weighed the rest, so the work does
 * not grow with `link`.
 *
 * @param {BlockRecords} records
 * @param {ArenaIndex} link
 * @param {import('../../ir/declarationCache.js').RuleDeclarationKeys} before the declarations of the rule before `link`
 * @param {ArenaIndex | -1} next the rule after `link`
 * @param {number[]} scratch
 * @param {number} [grownFrom]
 * @return {void}
 */
function seedSharedKeys(records, link, before, next, scratch, grownFrom) {
  const own = declarationKeys(records, link);
  scratch.length = 0;
  if (grownFrom !== undefined) {
    let at = grownFrom;
    for (; at < own.kept.length; at++) {
      const entry = records.entry(own.kept[at]);
      scratch.push(/** @type {DeclarationRecord} */ (entry).id);
    }
    if (next !== -1) {
      const { kept } = declarationKeys(records, next);
      collectKeys(records, kept, own.keySet, scratch);
    }
    keepKeysIn(scratch, before.keySet);
  } else if (own.kept.length <= before.kept.length) {
    // Reading the smaller list bounds the first intersection.
    collectKeys(records, own.kept, before.keySet, scratch);
  } else {
    collectKeys(records, before.kept, own.keySet, scratch);
  }
}

/**
 * Records in `earliest` the farthest pair before `resume` that a rewrite at
 * `link` can change, if it is farther than the recorded pair. A later rule
 * joins a group only by repeating the shared declarations, so the walk stops
 * at the first rule that breaks that run or after `PAIR_REACH` links.
 *
 * @param {RuleSequence} sequence
 * @param {ArenaIndex} link the index of a rule that a rewrite placed
 * @param {ArenaIndex | -1} resume the sweep's resume point; only pairs before it count
 * @param {number} offset how many links `link` stands after the first new rule
 * @param {number[]} scratch the declaration keys still shared by the walk
 * @param {import('./mergeState.js').default} mergeState
 * @param {{link: ArenaIndex | -1, distance: number}} earliest the best pair so far, as
 * the index of its earlier rule, and its distance in links from the first new rule
 * @param {number} [grownFrom] the position of the first declaration a join gave `link`
 * @return {void}
 */
export function earliestPairReaching(
  sequence,
  link,
  resume,
  offset,
  scratch,
  mergeState,
  earliest,
  grownFrom
) {
  const { records } = mergeState;
  const linked = /** @type {RuleRecord} */ (records.rule(link));
  const parent = records.links.parentOf(linked.index);
  let passed = false;
  let member = link;
  for (let depth = 1; ; depth++) {
    const prev = sequence.prevOf(member);
    if (prev === -1) break;
    const prevRule = /** @type {RuleRecord} */ (records.rule(prev));
    const other = declarationKeys(records, prevRule.index);
    if (depth === 1) {
      const next = sequence.nextOf(link);
      seedSharedKeys(records, linked.index, other, next, scratch, grownFrom);
    } else {
      keepKeysIn(scratch, other.keySet);
    }
    if (scratch.length === 0) break;
    // Walking back, the links past `resume` are earlier than it.
    if (passed) {
      const distance = depth - offset;
      if (earliest.link === -1 || distance > earliest.distance) {
        earliest.link = prev;
        earliest.distance = distance;
      }
    }
    if (prev === resume) passed = true;
    if (depth >= PAIR_REACH || records.links.parentOf(prev) !== parent) break;
    member = prev;
  }
}
