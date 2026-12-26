import type { ArenaIndex } from '../../../ir/blockRecord.js';
import type { BlockRecords } from '../../../ir/blockRecords.js';
import type { RunContext } from '../../../run/runContext.js';
import type { CustomPropertyNames } from './declarations.js';
/**
 * Rename the counters a document both defines and references. Rename nothing
 * when a new name would match a counter name that keeps its spelling.
 *
 * @param {(value: string, index: number) => string} encoder
 */
export default function counterReducer(encoder: (value: string, index: number) => string): {
    /**
     * @param {ArenaIndex} index
     * @param {BlockRecords} records
     */
    collect(index: ArenaIndex, records: BlockRecords): void;
    /**
     * @param {BlockRecords} records
     * @param {RunContext} context
     * @param {CustomPropertyNames} custom
     */
    transform(records: BlockRecords, context: RunContext, custom: CustomPropertyNames): void;
};
//# sourceMappingURL=counter.d.ts.map