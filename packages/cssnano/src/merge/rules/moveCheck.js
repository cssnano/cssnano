import { AT_RULE_BLOCK } from '../../ir/blockRecord.js';
import { overriddenBetween } from './overriddenWrites.js';
import { MOVE_CONFLICT, MOVE_FREE } from './lastWriteIndex.js';

/** @import MergeState from './mergeState.js' */
/** @import {BlockRecord} from '../../ir/blockRecord.js' */
/** @import {RuleRecord} from '../../ir/ruleRecord.js' */
/** @import LastWriteIndex from './lastWriteIndex.js' */

// Every join of non-adjacent siblings moves one of them past the siblings
// between, and asks here whether the cascade lets it. The index of the
// siblings' writes answers first; the override walk can only add permission.

/**
 * Whether `earlier` may move down into `later`, past the siblings between them
 * that its nodes would cross: no write between conflicts with its
 * declarations, or `later` is a block whose rules override every write that
 * does. A reorder or a barrier in `earlier` is never excused.
 *
 * @param {MergeState} mergeState
 * @param {LastWriteIndex} index the writes of the siblings, by position
 * @param {BlockRecord | RuleRecord} earlier
 * @param {BlockRecord | RuleRecord} later
 * @param {number} position the position of `earlier`
 * @return {boolean}
 */
export function mayMoveDown(mergeState, index, earlier, later, position) {
  const outcome = index.conflictsSinceNode(
    mergeState.records,
    earlier,
    position
  );
  if (outcome === MOVE_FREE) return true;
  return (
    outcome === MOVE_CONFLICT &&
    later.kind === AT_RULE_BLOCK &&
    overriddenBetween(mergeState, earlier, later)
  );
}
