import type { AtRule, ChildNode } from 'postcss';
import type { BlockRecords } from '../blockRecords.js';
import type { ArenaIndex, BlockRecord, NodeEntry } from '../blockRecord.js';
import type { TokenLists } from '../tokenLists.js';
/** @import {AtRule, ChildNode} from 'postcss' */
/** @import {BlockRecords} from '../blockRecords.js' */
/** @import {ArenaIndex, BlockRecord, NodeEntry} from '../blockRecord.js' */
/** @import {TokenListId, TokenLists} from '../tokenLists.js' */
/** The at-rules that one build finds invalid or ignored where they stand. */
export declare class IgnoredAtRules {
    #private;
    /** @type {Set<ArenaIndex>} the entries to remove before any transform */
    misplaced: Set<ArenaIndex>;
    /**
     * The first top-level `@import` or `@namespace` that browsers may judge
     * apart.
     *
     * @type {AtRule | undefined}
     */
    uncertain: AtRule | undefined;
    /**
     * Notes an `@else` that continues no chain. Call it before the at-rule is
     * placed, so that the entry before it is the container's last.
     *
     * @param {BlockRecords} records
     * @param {ArenaIndex} container
     * @param {BlockRecord | NodeEntry} entry an at-rule about to be placed
     */
    judgeElse(records: BlockRecords, container: ArenaIndex, entry: BlockRecord | NodeEntry): void;
    /**
     * Judges a top-level `@import` or `@namespace` by the nodes before it, from
     * the tokens the node's record holds.
     *
     * @param {BlockRecords} records
     * @param {TokenLists} tokenLists
     * @param {ChildNode} node the next top-level node
     * @param {ArenaIndex} index its entry
     */
    judgeTopLevel(records: BlockRecords, tokenLists: TokenLists, node: ChildNode, index: ArenaIndex): void;
}
//# sourceMappingURL=ignoredAtRules.d.ts.map