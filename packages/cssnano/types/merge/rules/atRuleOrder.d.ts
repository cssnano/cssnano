import type { BlockRecords } from '../../ir/blockRecords.js';
import type { BlockRecord, NodeEntry } from '../../ir/blockRecord.js';
import type { RuleRecord } from '../../ir/ruleRecord.js';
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
    #private;
    /**
     * @param {BlockRecord | NodeEntry} entry a transparent at-rule
     * @param {number} position
     */
    record(entry: BlockRecord | NodeEntry, position: number): void;
    /**
     * Whether moving `block` to `position` would carry a transparent at-rule it
     * holds past another of the same kind.
     *
     * @param {BlockRecords} records
     * @param {BlockRecord | RuleRecord} block
     * @param {number} position
     * @return {boolean}
     */
    reorders(records: BlockRecords, block: BlockRecord | RuleRecord, position: number): boolean;
    /**
     * Records the transparent at-rules of a block that moved to `position`.
     *
     * @param {BlockRecords} records
     * @param {BlockRecord | RuleRecord} block
     * @param {number} position
     */
    move(records: BlockRecords, block: BlockRecord | RuleRecord, position: number): void;
}
//# sourceMappingURL=atRuleOrder.d.ts.map