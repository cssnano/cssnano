/**
 * `revert-rule` gives its property the value it would have if the
 * declaration's rule were absent, so where a rule ends matters. Two groups of
 * declarations mean the same in one rule as in two unless one group rolls back
 * a property that the other sets: such groups are independent.
 */
import { PropertyWrites } from './propertyWrites.js';
import type { BlockRecords } from './blockRecords.js';
import type { ArenaIndex } from './blockRecord.js';
import type { DeclarationRecord } from './declarationRecord.js';
import type { PropertyKeys } from './propertyTable.js';
import type { TokenLists } from './tokenLists.js';
/**
 * The properties a group of declarations sets and rolls back, importance
 * aside: a rollback removes its rule whatever the importance.
 */
export declare class Effects {
    #private;
    /**
     * The properties the group sets, numbered by the position of each
     * declaration in it.
     *
     * @type {PropertyWrites}
     */
    writes: PropertyWrites;
    /** Whether one declaration of the group rolls back another. */
    dependent: boolean;
    /**
     * @param {PropertyKeys} keys
     * @return {boolean} whether the group rolls back the property
     */
    rollsBack(keys: PropertyKeys): boolean;
    /**
     * @param {TokenLists} tokenLists
     * @param {DeclarationRecord} declaration
     * @return {boolean} whether the declaration and the group are not independent
     */
    ties(tokenLists: TokenLists, declaration: DeclarationRecord): boolean;
    /**
     * @param {TokenLists} tokenLists
     * @param {DeclarationRecord} declaration
     */
    add(tokenLists: TokenLists, declaration: DeclarationRecord): void;
}
/**
 * Whether neither container rolls back a property that the other sets, by the
 * declarations each holds directly. Only those of `incoming` are read when
 * `receiving` was read before.
 *
 * @param {BlockRecords} records
 * @param {ArenaIndex} receiving the container that grows
 * @param {ArenaIndex} incoming
 * @return {boolean}
 */
export declare function areIndependentContainers(records: BlockRecords, receiving: ArenaIndex, incoming: ArenaIndex): boolean;
/**
 * Whether the runs of a container's declarations must stay apart: one of its
 * declarations rolls back another. A nested rule or at-rule between two of
 * them then ends a rule.
 *
 * @param {BlockRecords} records
 * @param {ArenaIndex} container
 * @return {boolean}
 */
export declare function keepsRunsApart(records: BlockRecords, container: ArenaIndex): boolean;
/**
 * @param {BlockRecords} records
 * @param {ArenaIndex} container
 * @param {PropertyKeys} keys
 * @return {boolean} whether a declaration of the container rolls the property back
 */
export declare function containerRollsBack(records: BlockRecords, container: ArenaIndex, keys: PropertyKeys): boolean;
/**
 * Whether the entry at `index` can stand between two runs of declarations: a
 * rule or an at-rule with something before it. In a container whose runs must
 * stay apart every such entry stays, even after the last declaration, so that
 * no transform has to find where the runs end.
 *
 * @param {BlockRecords} records
 * @param {ArenaIndex} index a linked entry
 * @return {boolean}
 */
export declare function separatesRuns(records: BlockRecords, index: ArenaIndex): boolean;
/**
 * Whether removing the entry at `index` could put two runs of declarations,
 * which its container keeps apart, into one rule.
 *
 * @param {BlockRecords} records
 * @param {ArenaIndex} index a linked entry
 * @return {boolean}
 */
export declare function separatesDependentRuns(records: BlockRecords, index: ArenaIndex): boolean;
/**
 * The declarations of a group that are not independent of the rest of it.
 *
 * @param {TokenLists} tokenLists
 * @param {readonly DeclarationRecord[]} declarations
 * @return {Set<DeclarationRecord>}
 */
export declare function dependentDeclarations(tokenLists: TokenLists, declarations: readonly DeclarationRecord[]): Set<DeclarationRecord>;
//# sourceMappingURL=independence.d.ts.map