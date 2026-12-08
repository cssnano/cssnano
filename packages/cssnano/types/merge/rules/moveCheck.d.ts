import type MergeState from './mergeState.js';
import type { BlockRecords } from '../../ir/blockRecords.js';
import type { BlockRecord } from '../../ir/blockRecord.js';
import type { DeclarationRecord } from '../../ir/declarationRecord.js';
import type { RuleRecord } from '../../ir/ruleRecord.js';
import type LastWriteIndex from './lastWriteIndex.js';
/** @import MergeState from './mergeState.js' */
/** @import {BlockRecords} from '../../ir/blockRecords.js' */
/** @import {BlockRecord} from '../../ir/blockRecord.js' */
/** @import {DeclarationRecord} from '../../ir/declarationRecord.js' */
/** @import {RuleRecord} from '../../ir/ruleRecord.js' */
/** @import LastWriteIndex from './lastWriteIndex.js' */
/**
 * Whether `later` may move up to `position`: no write after it conflicts with
 * those of `moved`, its entries, and its at-rules keep their order.
 *
 * @param {BlockRecords} records
 * @param {LastWriteIndex} index the writes of the siblings, by position
 * @param {BlockRecord | RuleRecord} later
 * @param {(RuleRecord | DeclarationRecord)[]} moved
 * @param {number} position the position of the earlier sibling
 * @return {boolean}
 */
export declare function mayMoveUp(records: BlockRecords, index: LastWriteIndex, later: BlockRecord | RuleRecord, moved: (RuleRecord | DeclarationRecord)[], position: number): boolean;
/**
 * Whether `moved`, the entries of `earlier`, may move down into `later`: no
 * write between conflicts with theirs, or `later` is a block whose rules
 * override every write that does. Only rules that nest nothing join, so a rule
 * `later` holds no rule that could override, and the walk is skipped.
 *
 * @param {MergeState} mergeState
 * @param {LastWriteIndex} index the writes of the siblings, by position
 * @param {BlockRecord | RuleRecord} earlier
 * @param {BlockRecord | RuleRecord} later
 * @param {(RuleRecord | DeclarationRecord)[]} moved
 * @param {number} position the position of `earlier`
 * @return {boolean}
 */
export declare function mayMoveDown(mergeState: MergeState, index: LastWriteIndex, earlier: BlockRecord | RuleRecord, later: BlockRecord | RuleRecord, moved: (RuleRecord | DeclarationRecord)[], position: number): boolean;
//# sourceMappingURL=moveCheck.d.ts.map