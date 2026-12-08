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
  // Reused by conflictsSinceIn, so a check allocates no set of its own.
  #elementScratch = /** @type {Set<string>} */ (new Set());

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
   * `conflictsSince` for entries that move with their rules: rule records,
   * whose declarations take the keys `elementKeysOf` gives, and bare declarations,
   * which count every write. Unknown keys count every write.
   *
   * @param {BlockRecords} records
   * @param {(RuleRecord | DeclarationRecord)[]} entries
   * @param {number} position
   * @return {boolean}
   */
  conflictsSinceIn(records, entries, position) {
    const elements = this.#elementScratch;
    elements.clear();
    for (const entry of entries) {
      const own =
        entry.kind === RULE ? elementKeysOf(records, entry.index) : null;
      if (own === null)
        return this.#conflictsIn(records, entries, position, null);
      for (const key of own) elements.add(key);
    }
    return this.#conflictsIn(records, entries, position, elements);
  }

  /**
   * @param {BlockRecords} records
   * @param {(RuleRecord | DeclarationRecord)[]} entries
   * @param {number} position
   * @param {Set<string> | null} elements
   * @return {boolean}
   */
  #conflictsIn(records, entries, position, elements) {
    if (this.#lastBarrier > position) return true;
    for (const entry of entries) {
      if (entry.kind === RULE) {
        if (this.#ruleConflicts(records, entry, position, elements))
          return true;
      } else if (this.#conflictsWith(entry, position, elements)) {
        return true;
      }
    }
    return false;
  }

  /**
   * Whether a write after `position` conflicts with a declaration of `rule`,
   * which are its own declarations, or the declarations of its nested block.
   *
   * @param {BlockRecords} records
   * @param {RuleRecord} rule
   * @param {number} position
   * @param {Set<string> | null} elements
   * @return {boolean}
   */
  #ruleConflicts(records, rule, position, elements) {
    if (rule.context === -1) {
      for (
        let declaration = firstDeclaration(records, rule.index);
        declaration !== undefined;
        declaration = nextDeclaration(records, declaration)
      ) {
        if (this.#conflictsWith(declaration, position, elements)) {
          return true;
        }
      }
      return false;
    }
    const { links } = records;
    for (
      let entry = links.firstChild(rule.index);
      entry !== -1;
      entry = links.nextSibling(entry)
    ) {
      const item = records.entry(entry);
      if (
        item.kind === DECLARATION &&
        this.#conflictsWith(item, position, elements)
      ) {
        return true;
      }
    }
    return false;
  }

  /**
   * Entries that moved to `position` are written there now: each rule record
   * writes its declarations under the element keys `elementKeysOf` gives it. Every
   * entry only ever moves forward, so a later write to the same property
   * is kept.
   *
   * @param {BlockRecords} records
   * @param {(RuleRecord | DeclarationRecord)[]} entries
   * @param {number} position
   */
  moveWrites(records, entries, position) {
    const { links } = records;
    for (const entry of entries) {
      if (entry.kind === RULE) {
        // `record` only reads the keys, so the record's own list is passed as is.
        const keys = elementKeysOf(records, entry.index);
        if (entry.context === -1) {
          for (
            let declaration = firstDeclaration(records, entry.index);
            declaration !== undefined;
            declaration = nextDeclaration(records, declaration)
          ) {
            this.record(declaration, position, keys);
          }
          continue;
        }
        for (
          let item = links.firstChild(entry.index);
          item !== -1;
          item = links.nextSibling(item)
        ) {
          const declaration = records.entry(item);
          if (declaration.kind === DECLARATION) {
            this.record(declaration, position, keys);
          }
        }
      } else {
        this.record(entry, position);
      }
    }
  }
}
