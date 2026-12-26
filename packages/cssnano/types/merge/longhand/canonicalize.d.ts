import type { BoxSupport } from './targetSupport.js';
import type { RunContext } from '../../run/runContext.js';
import type { BlockDeclarations } from './blockDeclarations.js';
import type { BlockRecords } from '../../ir/blockRecords.js';
import type { ArenaIndex } from '../../ir/blockRecord.js';
export type Block = {
    container: ArenaIndex;
    list: BlockDeclarations;
};
/** The longhand round of one run: the targets' tables and the blocked shorthands. */
export declare class LonghandRound {
    #private;
    placeShorthands: boolean;
    boxSupport: BoxSupport;
    blockedShorthands: Set<string>;
    pairShorthands: Set<string>;
    features: ReadonlySet<string>;
    run: RunContext;
    /**
     * @param {boolean} placeShorthands
     * @param {BoxSupport} boxSupport
     * @param {ReadonlySet<string>} pairShorthands
     * @param {RunContext} run the run whose tables and features the rounds read
     * @param {BlockRecords} records the run's records as built
     */
    constructor(placeShorthands: boolean, boxSupport: BoxSupport, pairShorthands: ReadonlySet<string>, run: RunContext, records: BlockRecords);
    /**
     * Folds and commits the root's own declarations.
     * @param {BlockRecords} records
     * @return {void}
     */
    root(records: BlockRecords): void;
    /**
     * The first pass: reduces a rule or at-rule block that holds a declaration.
     * Other entries are left alone.
     * @param {BlockRecords} records
     * @param {ArenaIndex} index the entry the pass reaches
     * @return {void}
     */
    first(records: BlockRecords, index: ArenaIndex): void;
    /**
     * The second pass: reduces a block again. A block whose declarations and
     * child links the build and merge left as they were is skipped, since the
     * first pass already reduced it with the same facts.
     * @param {BlockRecords} records
     * @param {ArenaIndex} index the entry the pass reaches
     * @return {void}
     */
    second(records: BlockRecords, index: ArenaIndex): void;
}
/**
 * The longhand round on the records: the root's own declarations are folded,
 * then every block that holds a declaration.
 *
 * @param {BlockRecords} records
 * @param {LonghandRound} round a round made with the records' run
 * @return {void}
 */
export declare function canonicalizeRecords(records: BlockRecords, round: LonghandRound): void;
//# sourceMappingURL=canonicalize.d.ts.map