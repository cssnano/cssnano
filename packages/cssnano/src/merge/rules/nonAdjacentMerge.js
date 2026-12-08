import { childEntriesOf } from '../../ir/blockChildren.js';
import LastWriteIndex from './lastWriteIndex.js';
import { WRITES, crossingOf } from './crossing.js';
import { mayMoveDown, mayMoveUp } from './moveCheck.js';
import { subtreeEntries } from './subtreeEntries.js';
import joinByDeclarations from './declarationJoin.js';
import RepeatScan from './repeatScan.js';
import { AT_RULE_BLOCK, RULE } from '../../ir/blockRecord.js';
import { isKeyframes } from '../../ir/tree/sameContainer.js';
import {
  appendToDeclarations,
  remove,
  takePlaceOf,
} from '../../ir/treeEdits.js';
import { adopt } from '../../ir/arenaEdits.js';
import { listKey } from '../../ir/selectorReads.js';

/** @import MergeState from './mergeState.js' */
/** @import {BlockRecords} from '../../ir/blockRecords.js' */
/** @import {BlockRecord, NodeEntry} from '../../ir/blockRecord.js' */
/** @import {DeclarationRecord} from '../../ir/declarationRecord.js' */
/** @import {RuleRecord} from '../../ir/ruleRecord.js' */

/**
 * The key under which a live entry can join an earlier sibling, or null if it
 * cannot join any.
 *
 * @param {RuleRecord | BlockRecord | DeclarationRecord | NodeEntry} entry
 * @param {boolean} joinRules
 * @return {string | number | null}
 */
function joinKey(entry, joinRules) {
  if (entry.kind === RULE) {
    return joinRules ? `{${listKey(entry.selectorIds)}` : null;
  }
  // `@font-face` and `@page` have block records too, so the name decides.
  // Siblings share their enclosing blocks, so their contexts are equal exactly
  // when their names and preludes are.
  if (entry.kind === AT_RULE_BLOCK && crossingOf(entry) === WRITES) {
    return entry.context;
  }
  return null;
}

/**
 * Joins siblings that apply under the same circumstances across any nodes
 * between them that set no conflicting property, in every container except
 * style rules, whose rules the scan handles.
 *
 * Rules with the same selector set the same properties on the same elements
 * at the same specificity. The later rule moves up into the earlier one or,
 * failing that, the earlier rule moves down into the later one. Joining
 * always shrinks the output because the selector is not repeated.
 *
 * Sibling `@media`, `@supports` or `@container` blocks with identical
 * conditions apply their content under the same circumstances, so one block
 * joins the other when nothing between them, at any depth, sets a property
 * that its declarations also set. Named `@layer` blocks are left
 * out: their order comes from where each layer first appears.
 *
 * Rules that set the same declarations in the same order also share one
 * rule: a later rule adds its selectors to the earlier one, and is removed,
 * when no node between them sets a property its declarations also set.
 *
 * A sweep joins each entry with the earlier one of its key that it has
 * already passed, and moves one of the pair past the entries between them. A
 * forward sweep resolves a chain of blocks that each move up to the next one,
 * since each join leaves the joined block in the place the later one held. A
 * block that moves down can instead unblock a pair the forward sweep passed,
 * so a backward sweep resolves a chain whose blocks each move down. Blocks
 * alternate between the two sweeps until one joins nothing. Rules join in the
 * first sweep alone: joining by selector can remove a declaration that would
 * have merged more selectors, so the scan must see every rule before any join.
 *
 * @param {BlockRecord} block the record of the container
 * @param {MergeState} mergeState
 * @return {boolean} whether anything was joined
 */
export function joinNonAdjacent(block, mergeState) {
  // Each join removes a live child of `block`, so L + 1 passes bound the loop.
  let budget = mergeState.records.links.childCount(block.index) + 1;
  let joined = joinSiblings(block, mergeState, false, !isKeyframes(block));
  for (let again = joined, backward = true; again; backward = !backward) {
    if (budget-- === 0) throw new Error('joins repeat past their bound');
    again = joinSiblings(block, mergeState, backward, false);
  }
  joined = joinByDeclarations(block, mergeState) || joined;
  const { records } = mergeState;
  for (let entry = records.links.firstChild(block.index); entry !== -1;) {
    // The next entry is read first, since joining a nested block edits only
    // the chain of that block.
    const next = records.links.nextSibling(entry);
    const nested = records.blockEntry(entry);
    if (nested) joined = joinNonAdjacent(nested, mergeState) || joined;
    entry = next;
  }
  return joined;
}

/**
 * One sweep over the children of `block`, in sweep order: document order
 * forward, and last to first backward. Positions in the index and in the
 * anchors are sweep positions, so writes count as written after a position
 * only when they are swept after it.
 *
 * @param {BlockRecord} block
 * @param {MergeState} mergeState
 * @param {boolean} backward
 * @param {boolean} joinRules whether rules with the same selector join
 * @return {boolean} whether anything was joined
 */
function joinSiblings(block, mergeState, backward, joinRules) {
  // A snapshot, since joining removes entries from the block.
  const entries = childEntriesOf(mergeState.records, block.index);
  const last = entries.length - 1;
  const keys = entries.map((entry) => joinKey(entry, joinRules));
  const scan = new RepeatScan();
  for (let s = 0; s <= last; s++) {
    const key = keys[backward ? last - s : s];
    if (key !== null) scan.see(key, s);
  }
  if (scan.start === Infinity) return false;

  const index = new LastWriteIndex();
  const { records } = mergeState;
  // The latest entry of each key, and its sweep position.
  /** @type {Map<string | number, {entry: BlockRecord | RuleRecord, position: number}>} */
  const anchors = new Map();
  let joined = false;
  for (let s = scan.start; s <= last; s++) {
    const position = backward ? last - s : s;
    const entry = /** @type {BlockRecord | RuleRecord} */ (entries[position]);
    const key = keys[position];
    const earlier = key === null ? undefined : anchors.get(key);
    const stands = earlier
      ? joinPair(
          mergeState,
          index,
          earlier.entry,
          entry,
          earlier.position,
          backward
        )
      : null;
    if (earlier === undefined || stands === null) {
      if (key !== null) anchors.set(key, { entry, position: s });
      index.recordNode(records, entry, s);
      continue;
    }
    joined = true;
    // The document-earlier record survives, so it is the anchor after the join.
    const survivor = backward ? entry : earlier.entry;
    if (stands === 'current') index.recordNode(records, survivor, s);
    anchors.set(/** @type {string | number} */ (key), {
      entry: survivor,
      position: stands === 'visited' ? earlier.position : s,
    });
  }
  return joined;
}

/**
 * Joins `current` with `visited`, the entry of the same key that the sweep
 * passed first, if the cascade lets one of them move past the entries between
 * them. The document-earlier of the two survives: the document-later one moves
 * up to it, or it moves down to the document-later one's place.
 *
 * The moved entry's writes are recorded at the place it takes. A survivor that
 * stands where `current` is swept is recorded there after the edit.
 *
 * @param {MergeState} mergeState
 * @param {LastWriteIndex} index
 * @param {BlockRecord | RuleRecord} visited
 * @param {BlockRecord | RuleRecord} current
 * @param {number} visitedPosition the sweep position of `visited`
 * @param {boolean} backward
 * @return {'visited' | 'current' | null} where the survivor stands, or null
 */
function joinPair(
  mergeState,
  index,
  visited,
  current,
  visitedPosition,
  backward
) {
  const { records } = mergeState;
  const earlier = /** @type {BlockRecord | RuleRecord} */ (
    backward ? current : visited
  );
  const later = /** @type {BlockRecord | RuleRecord} */ (
    backward ? visited : current
  );
  const rule = current.kind === RULE;
  if (
    rule &&
    !mergeState.canMerge(
      /** @type {RuleRecord} */ (earlier),
      /** @type {RuleRecord} */ (later)
    )
  ) {
    return null;
  }

  const laterEntries = rule
    ? [/** @type {RuleRecord} */ (later)]
    : subtreeEntries(records, /** @type {BlockRecord} */ (later));
  if (!laterEntries) return null;
  if (mayMoveUp(records, index, later, laterEntries, visitedPosition)) {
    // The later entry takes the visited place only in a forward sweep, where
    // it is `current`.
    if (!backward) {
      index.moveWrites(records, laterEntries, visitedPosition);
      if (!rule) index.atRules.move(records, later, visitedPosition);
    }
    absorb(mergeState, rule, earlier, later);
    remove(records, later.index);
    return backward ? 'current' : 'visited';
  }

  const earlierEntries = rule
    ? [/** @type {RuleRecord} */ (earlier)]
    : subtreeEntries(records, /** @type {BlockRecord} */ (earlier));
  if (!earlierEntries) return null;
  if (
    !mayMoveDown(
      mergeState,
      index,
      earlier,
      later,
      earlierEntries,
      visitedPosition
    )
  ) {
    return null;
  }
  // The earlier entry takes the visited place only in a backward sweep, where
  // it is `current`.
  if (backward) {
    index.moveWrites(records, earlierEntries, visitedPosition);
    index.atRules.move(
      records,
      /** @type {BlockRecord} */ (earlier),
      visitedPosition
    );
  }
  absorb(mergeState, rule, earlier, later);
  takePlaceOf(records, earlier.index, later.index);
  return backward ? 'visited' : 'current';
}

/**
 * The document-earlier record takes the content of the later one, earlier
 * content first.
 *
 * @param {MergeState} mergeState
 * @param {boolean} rule
 * @param {BlockRecord | RuleRecord} earlier
 * @param {BlockRecord | RuleRecord} later
 */
function absorb(mergeState, rule, earlier, later) {
  if (rule) {
    appendToDeclarations(mergeState, earlier.index, later.index);
  } else {
    adopt(mergeState.records, earlier.index, later.index);
  }
}
