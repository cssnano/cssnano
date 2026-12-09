import AtRuleOrder from './atRuleOrder.js';
import type { BlockRecords } from '../../ir/blockRecords.js';
import type { BlockRecord, NodeEntry } from '../../ir/blockRecord.js';
import type { RuleRecord } from '../../ir/ruleRecord.js';
import type { DeclarationRecord } from '../../ir/declarationRecord.js';
/** @import {BlockRecords} from '../../ir/blockRecords.js' */
/** @import {BlockRecord, NodeEntry} from '../../ir/blockRecord.js' */
/** @import {RuleRecord} from '../../ir/ruleRecord.js' */
/** @import {DeclarationRecord} from '../../ir/declarationRecord.js' */
/** A move past the siblings and its nodes finds nothing that stops it. */
export declare const MOVE_FREE = 0;
/** A write after the position conflicts with a declaration the move carries. */
export declare const MOVE_CONFLICT = 1;
/** A transparent at-rule that the move would carry past another of its kind. */
export declare const MOVE_REORDER = 2;
/** A barrier inside the nodes the move carries, which no move may cross. */
export declare const MOVE_BARRIER = 3;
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
    #private;
    /** The positions of the transparent at-rules, which write no property. */
    atRules: AtRuleOrder;
    /**
     * @param {Pick<DeclarationRecord, 'keys' | 'important'>} declaration
     * @param {number} position
     * @param {readonly string[] | null} [elements] element keys of the writing
     * rule, or null when they are unknown
     */
    record(declaration: Pick<DeclarationRecord, 'keys' | 'important'>, position: number, elements?: readonly string[] | null): void;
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
    recordNode(records: BlockRecords, entry: DeclarationRecord | RuleRecord | BlockRecord | NodeEntry, position: number): void;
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
    conflictsSince(declarations: DeclarationRecord[], position: number, elements?: Iterable<string> | null): boolean;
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
    conflictsSinceNode(records: BlockRecords, node: DeclarationRecord | RuleRecord | BlockRecord | NodeEntry, position: number): number;
}
//# sourceMappingURL=lastWriteIndex.d.ts.map