import type { ChildNode } from 'postcss';
import type { BlockRecords } from '../blockRecords.js';
import type { ArenaIndex } from '../blockRecord.js';
/**
 * Whether the next sibling, comments aside, is an `@else`. It reads by
 * position, since PostCSS's `next()` searches the siblings.
 *
 * @param {readonly ChildNode[]} siblings
 * @param {number} position the node's place among them
 * @return {boolean}
 */
export declare function isFollowedByElse(siblings: readonly ChildNode[], position: number): boolean;
/**
 * Whether an `@else` placed next in a container would continue no chain, so
 * it is invalid: only comments may stand between it and the group.
 *
 * @param {BlockRecords} records
 * @param {ArenaIndex} container
 * @param {ReadonlySet<ArenaIndex>} misplaced the entries already known to be ignored
 * @return {boolean}
 */
export declare function isMisplacedElse(records: BlockRecords, container: ArenaIndex, misplaced: ReadonlySet<ArenaIndex>): boolean;
//# sourceMappingURL=conditionalChain.d.ts.map