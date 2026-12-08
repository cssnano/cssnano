import type { BlockRecords } from '../../ir/blockRecords.js';
import type { BlockRecord } from '../../ir/blockRecord.js';
import type { DeclarationRecord } from '../../ir/declarationRecord.js';
import type { RuleRecord } from '../../ir/ruleRecord.js';
/**
 * The rule records and bare declarations of a block at any depth, in
 * document order, or null when the block holds an at-rule whose place in the
 * cascade is not modelled. The answer is not stored, so an edit cannot leave
 * it stale.
 *
 * @param {BlockRecords} records
 * @param {BlockRecord} block
 * @return {(RuleRecord | DeclarationRecord)[] | null}
 */
export declare function subtreeEntries(records: BlockRecords, block: BlockRecord): (RuleRecord | DeclarationRecord)[] | null;
//# sourceMappingURL=subtreeEntries.d.ts.map