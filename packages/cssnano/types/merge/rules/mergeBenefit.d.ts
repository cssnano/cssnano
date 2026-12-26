import type { ArenaIndex } from '../../ir/blockRecord.js';
import type { BlockRecords } from '../../ir/blockRecords.js';
import type MergeState from './mergeState.js';
/** @import {ArenaIndex} from '../../ir/blockRecord.js' */
/** @import {RuleRecord} from '../../ir/ruleRecord.js' */
/** @import {BlockRecords} from '../../ir/blockRecords.js' */
/** @import MergeState from './mergeState.js' */
export declare const NO_BENEFIT = -1;
/**
 * @param {BlockRecords} records
 * @param {ArenaIndex} first
 * @param {ArenaIndex} second
 * @return {number} the declarations in both rules when they have one selector,
 * else NO_BENEFIT
 */
export declare function joinBenefit(records: BlockRecords, first: ArenaIndex, second: ArenaIndex): number;
/**
 * Orders pairs for merging. For equal selectors it is the number of
 * declarations in both rules, since the selector is written once. Otherwise
 * it is the number of declarations the rules share, or 0 when only a move
 * into an equivalent parent or the removal of empty rules applies.
 *
 * @param {MergeState} mergeState its records hold both rules
 * @param {ArenaIndex} firstIndex
 * @param {ArenaIndex} secondIndex
 * @return {number} NO_BENEFIT when merging the pair cannot rewrite anything
 */
export declare function mergeBenefit(mergeState: MergeState, firstIndex: ArenaIndex, secondIndex: ArenaIndex): number;
//# sourceMappingURL=mergeBenefit.d.ts.map