import { sameContainer } from '../../ir/tree/sameContainer.js';
import { declarationKeys } from '../../ir/declarationCache.js';
import { hasSameSelectors } from '../../ir/selectorReads.js';

/** @import {ArenaIndex} from '../../ir/blockRecord.js' */
/** @import {RuleRecord} from '../../ir/ruleRecord.js' */
/** @import {BlockRecords} from '../../ir/blockRecords.js' */
/** @import MergeState from './mergeState.js' */

export const NO_BENEFIT = -1;

/**
 * @param {BlockRecords} records
 * @param {ArenaIndex} first
 * @param {ArenaIndex} second
 * @return {number} the declarations in both rules when they have one selector,
 * else NO_BENEFIT
 */
export function joinBenefit(records, first, second) {
  return hasSameSelectors(records, first, second)
    ? declarationKeys(records, first).kept.length +
        declarationKeys(records, second).kept.length
    : NO_BENEFIT;
}

/**
 * Orders pairs for merging. For equal selectors it is the number of
 * declarations in both rules, since the selector is written once. Otherwise
 * it is the number of declarations the rules share, or 0 when only a move
 * into an equivalent parent or the removal of empty rules applies.
 *
 * @param {MergeState} mergeState its records hold both rules
 * @param {ArenaIndex} firstIndex
 * @param {ArenaIndex} secondIndex
 * @return {number} NO_BENEFIT when merging the pair cannot rewrite anything
 */
export function mergeBenefit(mergeState, firstIndex, secondIndex) {
  const { records } = mergeState;
  const first = /** @type {RuleRecord} */ (records.rule(firstIndex));
  const second = /** @type {RuleRecord} */ (records.rule(secondIndex));
  const a = declarationKeys(records, firstIndex);
  const b = declarationKeys(records, secondIndex);
  const joined = joinBenefit(records, firstIndex, secondIndex);
  if (joined !== NO_BENEFIT) return joined;
  const aSmaller = a.kept.length <= b.kept.length;
  const smaller = aSmaller ? a : b;
  const larger = aSmaller ? b.keySet : a.keySet;
  let shared = 0;
  for (const key of smaller.keySet) {
    if (larger.has(key)) shared++;
  }
  if (shared > 0) return shared;
  const rewritesStructure =
    (a.kept.length === 0 && b.kept.length === 0) ||
    (records.links.parentOf(firstIndex) !==
      records.links.parentOf(secondIndex) &&
      sameContainer(mergeState.blockOf(first), mergeState.blockOf(second)));
  return rewritesStructure ? 0 : NO_BENEFIT;
}
