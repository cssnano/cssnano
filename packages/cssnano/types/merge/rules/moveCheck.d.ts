import type MergeState from './mergeState.js';
import type { BlockRecord } from '../../ir/blockRecord.js';
import type { RuleRecord } from '../../ir/ruleRecord.js';
import type LastWriteIndex from './lastWriteIndex.js';
/** @import MergeState from './mergeState.js' */
/** @import {BlockRecord} from '../../ir/blockRecord.js' */
/** @import {RuleRecord} from '../../ir/ruleRecord.js' */
/** @import LastWriteIndex from './lastWriteIndex.js' */
/**
 * Whether `earlier` may move down into `later`, past the siblings between them
 * that its nodes would cross: no write between conflicts with its
 * declarations, or `later` is a block whose rules override every write that
 * does. A reorder or a barrier in `earlier` is never excused.
 *
 * @param {MergeState} mergeState
 * @param {LastWriteIndex} index the writes of the siblings, by position
 * @param {BlockRecord | RuleRecord} earlier
 * @param {BlockRecord | RuleRecord} later
 * @param {number} position the position of `earlier`
 * @return {boolean}
 */
export declare function mayMoveDown(mergeState: MergeState, index: LastWriteIndex, earlier: BlockRecord | RuleRecord, later: BlockRecord | RuleRecord, position: number): boolean;
//# sourceMappingURL=moveCheck.d.ts.map