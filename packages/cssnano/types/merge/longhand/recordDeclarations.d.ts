import { BlockDeclarations } from './blockDeclarations.js';
import type { ArenaIndex } from '../../ir/blockRecord.js';
import type { BlockRecords } from '../../ir/blockRecords.js';
import type { DeclarationRecord } from '../../ir/declarationRecord.js';
import type { DeclarationItem } from './blockDeclarations.js';
import type { RunContext } from '../../run/runContext.js';
/**
 * The item of a declaration record: its text, which the value list spells, and
 * the fields a reducer reads or an edit writes.
 *
 * @param {DeclarationRecord} record
 * @param {RunContext} context
 * @return {DeclarationItem}
 */
export declare function itemOf(record: DeclarationRecord, context: RunContext): DeclarationItem;
/**
 * Reads the declarations of a block's chain into a list, with the run ends
 * among them. The list holds the declarations' text and tokens; the records
 * are read, not written.
 *
 * @param {BlockRecords} records
 * @param {RunContext} context the run's token lists, which the value lists name
 * @param {ArenaIndex} container the index of the block or rule
 * @return {BlockDeclarations}
 */
export declare function declarationsFromRecords(records: BlockRecords, context: RunContext, container: ArenaIndex): BlockDeclarations;
//# sourceMappingURL=recordDeclarations.d.ts.map