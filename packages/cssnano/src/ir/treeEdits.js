import { DECLARATION, isRuleOrAtRuleKind, RULE } from './blockRecord.js';
import { declarationIsEqual } from './declarations.js';
import { appendChild, writeContainerContext } from './arenaEdits.js';
import { receivingDeclarations } from './declarationCache.js';
import { separatesDependentRuns } from './independence.js';
import { assertJoinsNoRuns } from './linkChecks.js';
import { withWhitespaceOf } from './semicolonBefore.js';

/** @import {DeclarationRecord} from './declarationRecord.js' */
/** @import {BlockRecords} from './blockRecords.js' */
/** @import {BlockRecord, NodeEntry} from './blockRecord.js' */
/** @import {RuleRecord} from './ruleRecord.js' */
/** @import {ArenaIndex} from './blockRecord.js' */
/** @import MergeState from '../merge/rules/mergeState.js' */
/** @import {RunContext} from '../run/runContext.js' */

/**
 * The edits that rule merging makes to the records of the stylesheet. Each one
 * updates the records it touches, so a join cannot leave a stale answer
 * behind. The PostCSS nodes catch up at write-back, which rebuilds the child
 * lists that changed. Lib code outside this module edits through these names.
 */

/**
 * Removes an entry unless it keeps apart two runs of declarations that
 * `revert-rule` tells apart.
 *
 * @param {BlockRecords} records
 * @param {ArenaIndex} index a linked entry
 * @return {boolean} whether the entry was removed
 */
export function remove(records, index) {
  if (separatesDependentRuns(records, index)) return false;
  removeUnchecked(records, index);
  return true;
}

/**
 * Takes an entry whose removal is already known to join no runs that must stay
 * apart out of its parent's records at once. The PostCSS child list
 * catches up at write-back. When the entry leads the stylesheet, the whitespace
 * it held passes to the entry after it, as the PostCSS node removal leaves it.
 * A rule that loses its last nested rule or at-rule becomes plain.
 *
 * @param {BlockRecords} records
 * @param {ArenaIndex} index the index of the rule, the block of the at-rule, or another entry
 * @return {void}
 */
export function removeUnchecked(records, index) {
  assertJoinsNoRuns(records, index);
  const { links } = records;
  const parent = links.parentOf(index);
  const prev = links.prevSibling(index);
  const next = links.nextSibling(index);
  if (links.firstChild(records.root.index) === index) {
    if (next !== -1) {
      const follower = records.entry(next);
      follower.before = withWhitespaceOf(
        follower.before,
        records.entry(index).before
      );
    }
  }
  records.detach(index);
  if (parent === -1 || !isRuleOrAtRuleKind(records.entry(index).kind)) return;
  const holder = records.container(parent);
  if (
    holder?.kind === RULE &&
    holder.context !== -1 &&
    !nestsAround(records, prev, next)
  ) {
    writeContainerContext(holder, -1);
  }
}

/**
 * Whether a rule or an at-rule stands on either side of a gap in a chain. The
 * search widens on both sides at once, so removing the nested entries of a
 * rule one after another, in either direction, takes linear time.
 *
 * @param {BlockRecords} records
 * @param {ArenaIndex | -1} prev the entry before the gap
 * @param {ArenaIndex | -1} next the entry after the gap
 * @return {boolean}
 */
function nestsAround(records, prev, next) {
  const { links } = records;
  let before = prev;
  let after = next;
  while (before !== -1 || after !== -1) {
    if (before !== -1) {
      if (isRuleOrAtRuleKind(records.entry(before).kind)) return true;
      before = links.prevSibling(before);
    }
    if (after !== -1) {
      if (isRuleOrAtRuleKind(records.entry(after).kind)) return true;
      after = links.nextSibling(after);
    }
  }
  return false;
}

/**
 * Moves the entry `earlier`, which already holds the joined content, to the
 * place of `later`, so the joined node takes the later position and keeps the
 * whitespace before `later`.
 *
 * @param {BlockRecords} records
 * @param {ArenaIndex} earlier the index of a rule, or of the block of an at-rule
 * @param {ArenaIndex} later the index of a rule, or of the block of an at-rule, of the same kind
 * @return {void}
 */
export function takePlaceOf(records, earlier, later) {
  // The first child of the stylesheet leaves its place, so the child after it
  // takes the whitespace of `later`, which `earlier` takes too.
  const { before } = records.entry(later);
  const next =
    records.links.firstChild(records.root.index) === earlier
      ? records.links.nextSibling(earlier)
      : -1;
  records.moveBefore(later, earlier);
  records.detach(later);
  records.entry(earlier).before = before;
  if (next !== -1 && next !== later) {
    const follower = records.entry(next);
    follower.before = withWhitespaceOf(follower.before, before);
  }
}

/**
 * Appends the children of `incoming` to `receiving`, comments included. A
 * declaration of `incoming` is redundant only when the last declaration of
 * `receiving` that can set the same property already has an identical value.
 * Otherwise it revives an overridden value or overrides intermediate
 * declarations, so appending it is required to preserve the cascade result.
 *
 * Each pass reads the declarations of `receiving` before its duplicate test,
 * so a pass sees the appends before it. The loop's only edit of `receiving` is
 * appendChild, which keeps the entry fresh, so only the first read of a merge
 * can rebuild it.
 *
 * @param {MergeState} mergeState
 * @param {ArenaIndex} receiving
 * @param {ArenaIndex} incoming
 * @return {void}
 */
export function appendToDeclarations(mergeState, receiving, incoming) {
  const { records } = mergeState;
  const { links } = records;
  // Under checks, `rule` throws when the root does not reach the rule.
  records.rule(receiving);
  // Each child is unlinked before it is read, so the loop holds no link cursor
  // across an edit.
  for (
    let first = links.firstChild(incoming);
    first !== -1;
    first = links.firstChild(incoming)
  ) {
    const child = /** @type {DeclarationRecord | NodeEntry} */ (
      records.entry(first)
    );
    records.detach(first);
    if (child.kind === DECLARATION) {
      const { kept, writes } = receivingDeclarations(records, receiving);
      const last = writes.lastConflict(child.keys);
      if (
        last !== -1 &&
        declarationIsEqual(
          /** @type {DeclarationRecord} */ (records.entry(kept[last])),
          child
        )
      )
        continue;
    }
    appendChild(records, receiving, first);
  }
}

/**
 * Removes `records` from the records of their parent. The PostCSS child list
 * catches up at write-back.
 *
 * @param {MergeState} mergeState
 * @param {Set<ArenaIndex>} indices the indices of the rules to remove
 * @return {void}
 */
export function removeRules(mergeState, indices) {
  const arena = mergeState.records;
  for (const index of indices) {
    // Under checks, `rule` throws when the root does not reach the rule.
    arena.rule(index);
    // The joins skip a container whose runs must stay apart.
    removeUnchecked(arena, index);
  }
}
