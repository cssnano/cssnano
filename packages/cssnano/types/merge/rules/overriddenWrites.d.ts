import type MergeState from './mergeState.js';
import type { BlockRecord } from '../../ir/blockRecord.js';
import type { DeclarationRecord } from '../../ir/declarationRecord.js';
import type { RuleRecord } from '../../ir/ruleRecord.js';
/**
 * Whether a down-move of `earlier` to `later` may cross the writes between
 * them: `later` overrides every write between that conflicts with a `moved`
 * one, so none of them can win over the moved declarations. The walks are
 * bounded, so the cost is linear in the declarations crossed.
 *
 * @param {MergeState} mergeState
 * @param {BlockRecord | RuleRecord} earlier
 * @param {BlockRecord} later
 * @param {(RuleRecord | DeclarationRecord)[]} moved the entries of `earlier`
 * @return {boolean}
 */
export declare function overriddenBetween(mergeState: MergeState, earlier: BlockRecord | RuleRecord, later: BlockRecord, moved: (RuleRecord | DeclarationRecord)[]): boolean;
//# sourceMappingURL=overriddenWrites.d.ts.map