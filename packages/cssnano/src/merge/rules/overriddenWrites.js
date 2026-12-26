import { firstDeclaration, nextDeclaration } from '../../ir/blockChildren.js';
import { RULE } from '../../ir/blockRecord.js';
import { PropertyWrites } from '../../ir/propertyWrites.js';
import { elementKeysOf, listKey } from '../../ir/selectorReads.js';
import { containerRollsBack } from '../../ir/independence.js';
import { PASS, crossingOf } from './crossing.js';
import LastWriteIndex from './lastWriteIndex.js';
import { itemOf } from '../longhand/recordDeclarations.js';
import { BlockDeclarations } from '../longhand/blockDeclarations.js';
import { discardOverriddenDeclarations } from '../longhand/decl/overriddenDeclarations.js';

/** @import MergeState from './mergeState.js' */
/** @import {BlockRecords} from '../../ir/blockRecords.js' */
/** @import {BlockRecord} from '../../ir/blockRecord.js' */
/** @import {DeclarationRecord} from '../../ir/declarationRecord.js' */
/** @import {RuleRecord} from '../../ir/ruleRecord.js' */

// Bounds each walk over siblings or over the later block's children, so one
// check costs constant work however long the stylesheet is.
const siblingLimit = 16;
// Bounds the declarations read from the later rules for one write, so long
// rules do not make the check quadratic.
const declarationLimit = 64;

/**
 * Whether `override` drops `write` when both sit in one rule, as the longhand
 * merge decides it, so an invalid value overrides nothing. An important
 * override wins over a normal write in any order, so it is weighed as if both
 * had the importance of the write.
 *
 * @param {MergeState} mergeState
 * @param {DeclarationRecord} write
 * @param {DeclarationRecord} override
 * @return {boolean}
 */
function overridesWrite(mergeState, write, override) {
  const { runContext } = mergeState;
  const items = [itemOf(write, runContext), itemOf(override, runContext)];
  if (!write.important) items[1].important = false;
  const list = new BlockDeclarations(
    items,
    [0, 1],
    [write.index, override.index]
  );
  discardOverriddenDeclarations(list, runContext.features);
  return items[0].removed;
}

/**
 * Whether a rule of `later` with the selector list of `rule` has a declaration
 * that overrides `declaration`. The rule's selectors match wherever `rule`'s
 * do, so the override applies wherever `declaration` does, after it, and wins
 * over it. Only the first `siblingLimit` children of `later` and the first
 * `declarationLimit` declarations of its matching rules are read.
 *
 * @param {MergeState} mergeState
 * @param {BlockRecord} later
 * @param {RuleRecord} rule
 * @param {DeclarationRecord} declaration
 * @return {boolean}
 */
function overriddenByLater(mergeState, later, rule, declaration) {
  const { records } = mergeState;
  const { links } = records;
  const key = listKey(rule.selectorIds);
  // An override sets the property again, so other declarations need no items.
  const written = new PropertyWrites();
  written.record(declaration.keys, 0);
  let seen = 0;
  let read = 0;
  for (
    let entry = links.firstChild(later.index);
    entry !== -1;
    entry = links.nextSibling(entry)
  ) {
    if (++seen > siblingLimit) return false;
    const child = records.entry(entry);
    if (
      child.kind !== RULE ||
      child.context !== -1 ||
      listKey(child.selectorIds) !== key
    )
      continue;
    for (
      let override = firstDeclaration(records, child.index);
      override !== undefined;
      override = nextDeclaration(records, override)
    ) {
      if (++read > declarationLimit) return false;
      // A rule that rolls the property back, in the override itself or beside
      // it, overrides nothing.
      if (
        written.lastConflict(override.keys) !== -1 &&
        !containerRollsBack(
          records,
          mergeState.tokenLists,
          child.index,
          override.keys
        ) &&
        overridesWrite(mergeState, declaration, override)
      ) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Whether a down-move of `earlier` to `later` may cross the writes between
 * them: `later` overrides every write between that conflicts with a `moved`
 * one, so none of them can win over the moved declarations. The walks are
 * bounded, so the cost is linear in the declarations crossed.
 *
 * @param {MergeState} mergeState
 * @param {BlockRecord | RuleRecord} earlier
 * @param {BlockRecord} later
 * @return {boolean}
 */
export function overriddenBetween(mergeState, earlier, later) {
  const { records } = mergeState;
  const { links } = records;
  const movedWrites = new LastWriteIndex();
  movedWrites.recordNode(records, earlier, 0);
  let seen = 0;
  for (
    let entry = links.nextSibling(earlier.index);
    entry !== later.index;
    entry = links.nextSibling(entry)
  ) {
    if (entry === -1 || ++seen > siblingLimit) return false;
    const item = records.entry(entry);
    if (item.kind === RULE) {
      if (item.context !== -1) return false;
      const elements = elementKeysOf(records, item.index);
      for (
        let declaration = firstDeclaration(records, item.index);
        declaration !== undefined;
        declaration = nextDeclaration(records, declaration)
      ) {
        if (
          movedWrites.conflictsSince([declaration], -1, elements) &&
          !overriddenByLater(mergeState, later, item, declaration)
        ) {
          return false;
        }
      }
      continue;
    }
    if (crossingOf(item) !== PASS) return false;
  }
  return true;
}
