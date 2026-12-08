import {
  AT_RULE_BLOCK,
  AT_RULE_STATEMENT,
  RULE,
} from '../../ir/blockRecord.js';
import { PASS, crossingOf } from './crossing.js';

/** @import {BlockRecords} from '../../ir/blockRecords.js' */
/** @import {BlockRecord, NodeEntry} from '../../ir/blockRecord.js' */
/** @import {RuleRecord} from '../../ir/ruleRecord.js' */

/**
 * The latest position of each kind of transparent at-rule among the children
 * of one parent, with positions as `LastWriteIndex` takes them. Order matters
 * within a kind: the last definition of a name wins, and layers are ordered by
 * first appearance.
 */
export default class AtRuleOrder {
  /** @type {Map<string, number>} the latest position of each kind */
  #byKind = new Map();
  #last = -1;

  /**
   * @param {BlockRecord | NodeEntry} entry a transparent at-rule
   * @param {number} position
   */
  record(entry, position) {
    const kind = entry.orderKey;
    const previous = this.#byKind.get(kind) ?? -1;
    this.#byKind.set(kind, Math.max(previous, position));
    this.#last = Math.max(this.#last, position);
  }

  /**
   * Whether moving `block` to `position` would carry a transparent at-rule it
   * holds past another of the same kind.
   *
   * @param {BlockRecords} records
   * @param {BlockRecord | RuleRecord} block
   * @param {number} position
   * @return {boolean}
   */
  reorders(records, block, position) {
    // Most stylesheets have no such at-rule in between, so skip the walk.
    if (this.#last <= position) return false;
    const { links } = records;
    for (
      let index = links.firstChild(block.index);
      index !== -1;
      index = links.nextSibling(index)
    ) {
      const entry = records.entry(index);
      if (entry.kind === RULE) {
        if (entry.context !== -1 && this.reorders(records, entry, position))
          return true;
      } else if (
        entry.kind === AT_RULE_BLOCK ||
        entry.kind === AT_RULE_STATEMENT
      ) {
        if (crossingOf(entry) === PASS) {
          if ((this.#byKind.get(entry.orderKey) ?? -1) > position) return true;
        } else if (
          // Only a conditional group reaches here: `subtreeEntries` stops at a
          // barrier block at any depth, and the joins check their blocks with it
          // first, so a barrier block is never walked.
          entry.kind === AT_RULE_BLOCK &&
          this.reorders(records, entry, position)
        ) {
          return true;
        }
      }
    }
    return false;
  }

  /**
   * Records the transparent at-rules of a block that moved to `position`.
   *
   * @param {BlockRecords} records
   * @param {BlockRecord | RuleRecord} block
   * @param {number} position
   */
  move(records, block, position) {
    const { links } = records;
    for (
      let index = links.firstChild(block.index);
      index !== -1;
      index = links.nextSibling(index)
    ) {
      const entry = records.entry(index);
      if (entry.kind === RULE) {
        if (entry.context !== -1) this.move(records, entry, position);
      } else if (
        entry.kind === AT_RULE_BLOCK ||
        entry.kind === AT_RULE_STATEMENT
      ) {
        // A conditional group is walked; a barrier block is not, since
        // `subtreeEntries` stops at one before any move that calls this.
        if (crossingOf(entry) === PASS) this.record(entry, position);
        else if (entry.kind === AT_RULE_BLOCK)
          this.move(records, entry, position);
      }
    }
  }
}
