/**
 * `revert-rule` gives its property the value it would have if the
 * declaration's rule were absent, so where a rule ends matters. Two groups of
 * declarations mean the same in one rule as in two unless one group rolls back
 * a property that the other sets: such groups are independent.
 */
import { PropertyWrites } from './propertyWrites.js';
import { firstDeclaration, nextDeclaration } from './blockChildren.js';
import { isRuleOrAtRuleKind } from './blockRecord.js';

/** @import {BlockRecords} from './blockRecords.js' */
/** @import {ArenaIndex} from './blockRecord.js' */
/** @import {DeclarationRecord} from './declarationRecord.js' */
/** @import {PropertyKeys} from './propertyTable.js' */
/** @import {TokenLists} from './tokenLists.js' */

/**
 * @param {TokenLists} tokenLists
 * @param {DeclarationRecord} declaration
 * @return {boolean} whether the declaration's value can roll its property back
 */
function rollsBack(tokenLists, declaration) {
  return tokenLists.mayHoldRevertRule(declaration.valueList);
}

/**
 * The properties a group of declarations sets and rolls back, importance
 * aside: a rollback removes its rule whatever the importance.
 */
export class Effects {
  #sets = new PropertyWrites();
  #rollbacks = new PropertyWrites();
  /** Whether one declaration of the group rolls back another. */
  dependent = false;
  /** How many declarations were added. */
  size = 0;

  /**
   * @param {PropertyKeys} keys
   * @return {boolean} whether the group rolls back the property
   */
  rollsBack(keys) {
    return this.#rollbacks.lastConflict(keys) !== -1;
  }

  /**
   * @param {TokenLists} tokenLists
   * @param {DeclarationRecord} declaration
   * @return {boolean} whether the declaration and the group are not independent
   */
  ties(tokenLists, declaration) {
    return (
      this.rollsBack(declaration.keys) ||
      (rollsBack(tokenLists, declaration) &&
        this.#sets.lastConflict(declaration.keys) !== -1)
    );
  }

  /**
   * @param {TokenLists} tokenLists
   * @param {DeclarationRecord} declaration
   */
  add(tokenLists, declaration) {
    this.dependent ||= this.ties(tokenLists, declaration);
    this.#sets.record(declaration.keys, 0);
    if (rollsBack(tokenLists, declaration)) {
      this.#rollbacks.record(declaration.keys, 0);
    }
    this.size++;
  }
}

/**
 * The effects of the declarations a container holds directly. They are kept
 * with its declaration keys and extended by what was appended since, so a
 * container that grows join by join is read once.
 *
 * @param {BlockRecords} records
 * @param {TokenLists} tokenLists
 * @param {ArenaIndex} container a rule or a block
 * @return {Effects}
 */
function effectsOf(records, tokenLists, container) {
  const entry = records.declarations.keysOf(records, container);
  const effects = (entry.effects ??= new Effects());
  while (effects.size < entry.kept.length) {
    effects.add(
      tokenLists,
      /** @type {DeclarationRecord} */ (records.entry(entry.kept[effects.size]))
    );
  }
  return effects;
}

/**
 * Whether neither container rolls back a property that the other sets, by the
 * declarations each holds directly. Only those of `incoming` are read when
 * `receiving` was read before.
 *
 * @param {BlockRecords} records
 * @param {TokenLists} tokenLists
 * @param {ArenaIndex} receiving the container that grows
 * @param {ArenaIndex} incoming
 * @return {boolean}
 */
export function areIndependentContainers(
  records,
  tokenLists,
  receiving,
  incoming
) {
  if (!tokenLists.anyMayHoldRevertRule) return true;
  const effects = effectsOf(records, tokenLists, receiving);
  for (
    let declaration = firstDeclaration(records, incoming);
    declaration !== undefined;
    declaration = nextDeclaration(records, declaration)
  ) {
    if (effects.ties(tokenLists, declaration)) return false;
  }
  return true;
}

/**
 * Whether the runs of a container's declarations must stay apart: one of its
 * declarations rolls back another. A nested rule or at-rule between two of
 * them then ends a rule.
 *
 * @param {BlockRecords} records
 * @param {TokenLists} tokenLists
 * @param {ArenaIndex} container
 * @return {boolean}
 */
export function keepsRunsApart(records, tokenLists, container) {
  return (
    tokenLists.anyMayHoldRevertRule &&
    effectsOf(records, tokenLists, container).dependent
  );
}

/**
 * @param {BlockRecords} records
 * @param {TokenLists} tokenLists
 * @param {ArenaIndex} container
 * @param {PropertyKeys} keys
 * @return {boolean} whether a declaration of the container rolls the property back
 */
export function containerRollsBack(records, tokenLists, container, keys) {
  return (
    tokenLists.anyMayHoldRevertRule &&
    effectsOf(records, tokenLists, container).rollsBack(keys)
  );
}

/**
 * Whether the entry at `index` can stand between two runs of declarations: a
 * rule or an at-rule with something before it.
 *
 * @param {BlockRecords} records
 * @param {ArenaIndex} index a linked entry
 * @return {boolean}
 */
export function separatesRuns(records, index) {
  return (
    records.links.prevSibling(index) !== -1 &&
    isRuleOrAtRuleKind(records.entry(index).kind)
  );
}

/**
 * Whether removing the entry at `index` could put two runs of declarations,
 * which its container keeps apart, into one rule.
 *
 * @param {BlockRecords} records
 * @param {TokenLists} tokenLists
 * @param {ArenaIndex} index a linked entry
 * @return {boolean}
 */
export function separatesDependentRuns(records, tokenLists, index) {
  return (
    tokenLists.anyMayHoldRevertRule &&
    separatesRuns(records, index) &&
    keepsRunsApart(
      records,
      tokenLists,
      /** @type {ArenaIndex} */ (records.links.parentOf(index))
    )
  );
}

/**
 * The declarations of a group that are not independent of the rest of it.
 *
 * @param {TokenLists} tokenLists
 * @param {readonly DeclarationRecord[]} declarations
 * @return {Set<DeclarationRecord>}
 */
export function dependentDeclarations(tokenLists, declarations) {
  /** @type {Set<DeclarationRecord>} */
  const dependent = new Set();
  // Each pass finds the declarations tied to one on one side of them.
  for (const pass of [declarations, declarations.toReversed()]) {
    const effects = new Effects();
    for (const declaration of pass) {
      if (effects.ties(tokenLists, declaration)) dependent.add(declaration);
      effects.add(tokenLists, declaration);
    }
  }
  return dependent;
}
