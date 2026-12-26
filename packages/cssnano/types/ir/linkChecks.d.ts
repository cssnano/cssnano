import type { BlockRecords } from './blockRecords.js';
import type { ArenaIndex } from './blockRecord.js';
/**
 * The checks of the arena's links. Each one only throws, and returns at once
 * unless the run checks consistency, so production never does its work.
 */
/**
 * Under checks, walks `parentOf` up from `index` and throws when the walk stops
 * at -1 before the root. An entry linked nowhere is removed, so it throws too.
 *
 * @param {BlockRecords} records
 * @param {number} index an index that the arena gave, or -1
 * @return {void}
 * @throws {Error} under checks, when `index` is not reached by the root
 */
export declare function assertReached(records: BlockRecords, index: number): void;
/**
 * Under checks, the entry at `index` must stand in no chain, since a second
 * link would leave it in two; the container that receives it must reach the
 * root, and a rule or an at-rule may join only a rule that nests.
 *
 * @param {BlockRecords} records
 * @param {number} block the container that receives the entry
 * @param {number} index the entry that is linked into it
 * @return {void}
 * @throws {Error} under checks, when the link would lose the entry or leave it in two chains
 */
export declare function assertCanLink(records: BlockRecords, block: number, index: number): void;
/**
 * Under checks, throws when removing the entry at `index` would put two runs of
 * declarations, which its container keeps apart, into one rule.
 *
 * @param {BlockRecords} records
 * @param {ArenaIndex} index a linked entry
 * @return {void}
 * @throws {Error} under checks, when the removal joins runs that stay apart
 */
export declare function assertJoinsNoRuns(records: BlockRecords, index: ArenaIndex): void;
//# sourceMappingURL=linkChecks.d.ts.map