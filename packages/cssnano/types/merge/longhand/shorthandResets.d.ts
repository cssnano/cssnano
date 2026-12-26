import type { BlockRecords } from '../../ir/blockRecords.js';
import type { RunContext } from '../../run/runContext.js';
/**
 * The shorthands whose other resets matter to the run: a merge that wrote one
 * would override a declaration, and one that dropped it would revive one. The
 * whole stylesheet counts, since one element can match several rules.
 *
 * @param {BlockRecords} records the records as built
 * @param {RunContext} run
 * @return {Set<string>}
 */
export declare function blockedShorthands(records: BlockRecords, run: RunContext): Set<string>;
//# sourceMappingURL=shorthandResets.d.ts.map