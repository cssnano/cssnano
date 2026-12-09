/** @import {BlockRecord, NodeEntry} from '../../ir/blockRecord.js' */
import type { BlockRecord, NodeEntry } from '../../ir/blockRecord.js';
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
     * Whether moving the transparent at-rule `entry` to `position` would carry it
     * past another of its kind.
     *
     * @param {BlockRecord | NodeEntry} entry a transparent at-rule
     * @param {number} position
     * @return {boolean}
     */
    reorders(entry: BlockRecord | NodeEntry, position: number): boolean;
}
//# sourceMappingURL=atRuleOrder.d.ts.map