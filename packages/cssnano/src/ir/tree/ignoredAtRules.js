import { AT_RULE_BLOCK, COMMENT, DECLARATION, RULE } from '../blockRecord.js';
import { isMisplacedElse } from './conditionalChain.js';
import { IGNORED, ImportPlacement, UNCERTAIN } from './importPlacement.js';

/** @import {AtRule, ChildNode} from 'postcss' */
/** @import {BlockRecords} from '../blockRecords.js' */
/** @import {ArenaIndex, BlockRecord, NodeEntry} from '../blockRecord.js' */
/** @import {TokenListId, TokenLists} from '../tokenLists.js' */

/** The at-rules that one build finds invalid or ignored where they stand. */
export class IgnoredAtRules {
  /** @type {Set<ArenaIndex>} the entries to remove before any transform */
  misplaced = new Set();

  /**
   * The first top-level `@import` or `@namespace` that browsers may judge
   * apart.
   *
   * @type {AtRule | undefined}
   */
  uncertain;

  #placement = new ImportPlacement();

  /**
   * Notes an `@else` that continues no chain. Call it before the at-rule is
   * placed, so that the entry before it is the container's last.
   *
   * @param {BlockRecords} records
   * @param {ArenaIndex} container
   * @param {BlockRecord | NodeEntry} entry an at-rule about to be placed
   */
  judgeElse(records, container, entry) {
    if (
      entry.name === 'else' &&
      isMisplacedElse(records, container, this.misplaced)
    ) {
      // The index that placing the entry gives it.
      this.misplaced.add(/** @type {ArenaIndex} */ (records.entryCount()));
    }
  }

  /**
   * Judges a top-level `@import` or `@namespace` by the nodes before it, from
   * the tokens the node's record holds.
   *
   * @param {BlockRecords} records
   * @param {TokenLists} tokenLists
   * @param {ChildNode} node the next top-level node
   * @param {ArenaIndex} index its entry
   */
  judgeTopLevel(records, tokenLists, node, index) {
    const entry = records.entry(index);
    let list = -1;
    if (entry.kind === RULE) list = entry.writtenList;
    else if (entry.kind !== DECLARATION && entry.kind !== COMMENT) {
      list = entry.preludeId;
    }
    const verdict = this.#placement.read(
      node,
      list === -1 ? [] : tokenLists.get(/** @type {TokenListId} */ (list)),
      entry.kind === RULE || entry.kind === AT_RULE_BLOCK
    );
    if (verdict === IGNORED) this.misplaced.add(index);
    if (verdict === UNCERTAIN) {
      this.uncertain ??= /** @type {AtRule} */ (node);
    }
  }
}
