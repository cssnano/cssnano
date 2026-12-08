import { AT_RULE_BLOCK } from '../../ir/blockRecord.js';
import { overriddenBetween } from './overriddenWrites.js';

/** @import MergeState from './mergeState.js' */
/** @import {BlockRecords} from '../../ir/blockRecords.js' */
/** @import {BlockRecord} from '../../ir/blockRecord.js' */
/** @import {DeclarationRecord} from '../../ir/declarationRecord.js' */
/** @import {RuleRecord} from '../../ir/ruleRecord.js' */
/** @import LastWriteIndex from './lastWriteIndex.js' */

// Every join of non-adjacent siblings moves one of them past the siblings
// between, and asks here whether the cascade lets it. The index of the
// siblings' writes answers first; the override walk can only add permission.

/**
 * Whether `later` may move up to `position`: no write after it conflicts with
 * those of `moved`, its entries, and its at-rules keep their order.
 *
 * @param {BlockRecords} records
 * @param {LastWriteIndex} index the writes of the siblings, by position
 * @param {BlockRecord | RuleRecord} later
 * @param {(RuleRecord | DeclarationRecord)[]} moved
 * @param {number} position the position of the earlier sibling
 * @return {boolean}
 */
export function mayMoveUp(records, index, later, moved, position) {
  return (
    !index.atRules.reorders(records, later, position) &&
    !index.conflictsSinceIn(records, moved, position)
  );
}

/**
 * Whether `moved`, the entries of `earlier`, may move down into `later`: no
 * write between conflicts with theirs, or `later` is a block whose rules
 * override every write that does. Only rules that nest nothing join, so a rule
 * `later` holds no rule that could override, and the walk is skipped.
 *
 * @param {MergeState} mergeState
 * @param {LastWriteIndex} index the writes of the siblings, by position
 * @param {BlockRecord | RuleRecord} earlier
 * @param {BlockRecord | RuleRecord} later
 * @param {(RuleRecord | DeclarationRecord)[]} moved
 * @param {number} position the position of `earlier`
 * @return {boolean}
 */
export function mayMoveDown(
  mergeState,
  index,
  earlier,
  later,
  moved,
  position
) {
  // No later rule can make up for a change in the order of at-rules.
  if (index.atRules.reorders(mergeState.records, earlier, position))
    return false;
  if (!index.conflictsSinceIn(mergeState.records, moved, position)) return true;
  return (
    later.kind === AT_RULE_BLOCK &&
    overriddenBetween(mergeState, earlier, later, moved)
  );
}
