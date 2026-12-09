import { firstDeclaration, nextDeclaration } from '../../ir/blockChildren.js';
import {
  AT_RULE_BLOCK,
  AT_RULE_STATEMENT,
  DECLARATION,
  RULE,
} from '../../ir/blockRecord.js';
import { PropertyWrites } from '../../ir/propertyWrites.js';
import { elementKeysOf } from '../../ir/selectorReads.js';
import AtRuleOrder from './atRuleOrder.js';
import { BARRIER, PASS, WRITES, crossingOf } from './crossing.js';

/** @import {BlockRecords} from '../../ir/blockRecords.js' */
/** @import {BlockRecord, NodeEntry} from '../../ir/blockRecord.js' */
/** @import {RuleRecord} from '../../ir/ruleRecord.js' */
/** @import {DeclarationRecord} from '../../ir/declarationRecord.js' */

// Conditional group rules hold ordinary rules whose declarations cascade as
// they do at the top level. A move may cross a transparent at-rule, which
// writes no property, unless the moved block holds one of the same kind. Any
// other at-rule is a barrier.

/** A move past the siblings and its nodes finds nothing that stops it. */
export const MOVE_FREE = 0;
/** A write after the position conflicts with a declaration the move carries. */
export const MOVE_CONFLICT = 1;
/** A transparent at-rule that the move would carry past another of its kind. */
export const MOVE_REORDER = 2;
/** A barrier inside the nodes the move carries, which no move may cross. */
export const MOVE_BARRIER = 3;

/**
 * A table of the latest position at which each property was declared among
 * the children of one parent, visited in sweep order. It tells whether a
 * conflicting declaration appears after a given position, in time linear in
 * the number of longhands the property expands to. The answers match
 * `isConflictingProp`; the table only computes them faster.
 *
 * Writes are also grouped by the element they set, so a move to known
 * elements ignores writes to other elements: a writer whose element is
 * unknown counts for every move.
 *
 * Positions are chosen by the caller and increase in sweep order. A
 * declaration at position p does not count as appearing after p.
 */
export default class LastWriteIndex {
  // Writes are kept per importance: an `!important` declaration beats a normal
  // one whatever their order, so only writes of the same importance conflict.
  // Each pair is indexed by importance: 0 for normal, 1 for `!important`.
  /** @type {[PropertyWrites, PropertyWrites]} */
  #all = [new PropertyWrites(), new PropertyWrites()];
  /** @type {[PropertyWrites, PropertyWrites]} */
  #unknownElement = [new PropertyWrites(), new PropertyWrites()];
  /** @type {[Map<string, PropertyWrites>, Map<string, PropertyWrites>]} */
  #byElement = [new Map(), new Map()];
  #lastBarrier = -1;
  /** The positions of the transparent at-rules, which write no property. */
  atRules = new AtRuleOrder();

  /**
   * @param {Pick<DeclarationRecord, 'keys' | 'important'>} declaration
   * @param {number} position
   * @param {readonly string[] | null} [elements] element keys of the writing
   * rule, or null when they are unknown
   */
  record(declaration, position, elements = null) {
    const { keys } = declaration;
    const lane = declaration.important ? 1 : 0;
    this.#all[lane].record(keys, position);
    if (elements === null) {
      this.#unknownElement[lane].record(keys, position);
      return;
    }
    const byElement = this.#byElement[lane];
    for (const element of elements) {
      let writes = byElement.get(element);
      if (!writes) {
        writes = new PropertyWrites();
        byElement.set(element, writes);
      }
      writes.record(keys, position);
    }
  }

  /**
   * Record every write a child of the parent makes, under the element keys
   * `elementKeysOf` gives its rule. A transparent at-rule writes nothing, but
   * its position is kept so that at-rules of its kind are not reordered. A
   * barrier at-rule is one that moving anything across is not known to
   * preserve the cascade.
   *
   * @param {BlockRecords} records the arena that holds the entries
   * @param {DeclarationRecord | RuleRecord | BlockRecord | NodeEntry} entry a
   * live entry of a block
   * @param {number} position
   * @return {void}
   */
  recordNode(records, entry, position) {
    this.#recordNode(records, entry, position, null);
  }

  /**
   * @param {BlockRecords} records
   * @param {DeclarationRecord | RuleRecord | BlockRecord | NodeEntry} entry
   * @param {number} position
   * @param {string[] | null} keys
   */
  #recordNode(records, entry, position, keys) {
    if (entry.kind === RULE) {
      const own = elementKeysOf(records, entry.index);
      if (entry.context !== -1) {
        this.#recordBlock(records, entry.index, position, own);
        return;
      }
      // A rule without a block writes its declarations only.
      for (
        let declaration = firstDeclaration(records, entry.index);
        declaration !== undefined;
        declaration = nextDeclaration(records, declaration)
      )
        this.record(declaration, position, own);
      return;
    }
    const crossing = crossingOf(entry);
    if (crossing === BARRIER) {
      this.#lastBarrier = Math.max(this.#lastBarrier, position);
    } else if (crossing === PASS) {
      if (entry.kind === AT_RULE_BLOCK || entry.kind === AT_RULE_STATEMENT) {
        this.atRules.record(entry, position);
      }
    } else if (crossing === WRITES) {
      if (entry.kind === DECLARATION) {
        this.record(entry, position, keys);
      } else if (entry.kind === AT_RULE_BLOCK) {
        this.#recordBlock(records, entry.index, position, keys);
      }
    }
  }

  /**
   * Records the writes of every live entry of a block, in place, since a copy
   * of the children would cost an allocation at every block.
   *
   * @param {BlockRecords} records
   * @param {number} block the index of the block, or of the rule that nests
   * @param {number} position
   * @param {string[] | null} keys
   */
  #recordBlock(records, block, position, keys) {
    const { links } = records;
    for (
      let entry = links.firstChild(block);
      entry !== -1;
      entry = links.nextSibling(entry)
    ) {
      this.#recordNode(records, records.entry(entry), position, keys);
    }
  }

  /**
   * Whether a write after `position` conflicts with one of `declarations`,
   * counting only writes that can set an element in `elements`, the non-empty
   * element keys of the rules moving to `position`. Null counts every write.
   *
   * @param {DeclarationRecord[]} declarations
   * @param {number} position
   * @param {Iterable<string> | null} [elements]
   * @return {boolean}
   */
  conflictsSince(declarations, position, elements = null) {
    if (this.#lastBarrier > position) return true;
    // Plain loops, so the check allocates nothing per call.
    for (const declaration of declarations) {
      if (this.#conflictsWith(declaration, position, elements)) return true;
    }
    return false;
  }

  /**
   * @param {Pick<DeclarationRecord, 'keys' | 'important'>} declaration
   * @param {number} position
   * @param {Iterable<string> | null} elements the element keys, or null for
   * every element
   * @return {boolean}
   */
  #conflictsWith(declaration, position, elements) {
    const { keys } = declaration;
    const lane = declaration.important ? 1 : 0;
    if (elements === null) return this.#all[lane].lastConflict(keys) > position;
    if (this.#unknownElement[lane].lastConflict(keys) > position) return true;
    for (const element of elements) {
      const writes = this.#byElement[lane].get(element);
      if (writes && writes.lastConflict(keys) > position) return true;
    }
    return false;
  }

  /**
   * The worst outcome of moving `node` past `position`, as `recordNode` would
   * record it there: a barrier at any depth, a transparent at-rule that moves
   * past another of its kind, a write that conflicts with a declaration it
   * carries, or none of these. A barrier among the siblings past `position`
   * counts as a conflict, which no override excuses, so the walk still finds a
   * reorder or barrier inside `node`.
   *
   * @param {BlockRecords} records
   * @param {DeclarationRecord | RuleRecord | BlockRecord | NodeEntry} node
   * @param {number} position
   * @return {number} one of the `MOVE_*` outcomes
   */
  conflictsSinceNode(records, node, position) {
    const worst = this.#lastBarrier > position ? MOVE_CONFLICT : MOVE_FREE;
    return this.#walkNode(records, node, position, null, worst);
  }

  /**
   * @param {BlockRecords} records
   * @param {DeclarationRecord | RuleRecord | BlockRecord | NodeEntry} entry
   * @param {number} position
   * @param {readonly string[] | null} keys the element keys of the rule that
   * nests `entry`, or null for every element
   * @param {number} worst the outcome found so far
   * @return {number}
   */
  #walkNode(records, entry, position, keys, worst) {
    if (entry.kind === RULE) {
      const own = elementKeysOf(records, entry.index);
      if (entry.context !== -1) {
        return this.#walkBlock(records, entry.index, position, own, worst);
      }
      // A rule without a block writes its declarations only.
      let outcome = worst;
      for (
        let declaration = firstDeclaration(records, entry.index);
        declaration !== undefined && outcome === MOVE_FREE;
        declaration = nextDeclaration(records, declaration)
      ) {
        outcome = this.#walkDeclaration(declaration, position, own, outcome);
      }
      return outcome;
    }
    const crossing = crossingOf(entry);
    if (crossing === BARRIER) return MOVE_BARRIER;
    if (crossing === PASS) {
      const reorders =
        (entry.kind === AT_RULE_BLOCK || entry.kind === AT_RULE_STATEMENT) &&
        this.atRules.reorders(entry, position);
      return reorders ? Math.max(worst, MOVE_REORDER) : worst;
    }
    if (entry.kind === DECLARATION) {
      return this.#walkDeclaration(entry, position, keys, worst);
    }
    if (entry.kind === AT_RULE_BLOCK) {
      return this.#walkBlock(records, entry.index, position, keys, worst);
    }
    return worst;
  }

  /**
   * Walks the live entries of a block in place, and stops at a barrier.
   *
   * @param {BlockRecords} records
   * @param {number} block the index of the block, or of the rule that nests
   * @param {number} position
   * @param {readonly string[] | null} keys
   * @param {number} worst
   * @return {number}
   */
  #walkBlock(records, block, position, keys, worst) {
    const { links } = records;
    let outcome = worst;
    for (
      let entry = links.firstChild(block);
      entry !== -1 && outcome !== MOVE_BARRIER;
      entry = links.nextSibling(entry)
    ) {
      outcome = this.#walkNode(
        records,
        records.entry(entry),
        position,
        keys,
        outcome
      );
    }
    return outcome;
  }

  /**
   * @param {DeclarationRecord} declaration
   * @param {number} position
   * @param {readonly string[] | null} keys
   * @param {number} worst
   * @return {number}
   */
  #walkDeclaration(declaration, position, keys, worst) {
    // Once the move conflicts, a declaration cannot make it any worse.
    if (worst !== MOVE_FREE) return worst;
    return this.#conflictsWith(declaration, position, keys)
      ? MOVE_CONFLICT
      : MOVE_FREE;
  }
}
