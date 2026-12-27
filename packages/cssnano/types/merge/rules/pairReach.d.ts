import type { ArenaIndex } from '../../ir/blockRecord.js';
import type RuleSequence from './ruleSequence.js';
/**
 * Records in `earliest` the farthest pair before `resume` that a rewrite at
 * `link` can change, if it is farther than the recorded pair. A later rule
 * joins a group only by repeating the shared declarations, so the walk stops
 * at the first rule that breaks that run or after `PAIR_REACH` links.
 *
 * @param {RuleSequence} sequence
 * @param {ArenaIndex} link the index of a rule that a rewrite placed
 * @param {ArenaIndex | -1} resume the sweep's resume point; only pairs before it count
 * @param {number} offset how many links `link` stands after the first new rule
 * @param {number[]} scratch the declaration keys still shared by the walk
 * @param {import('./mergeState.js').default} mergeState
 * @param {{link: ArenaIndex | -1, distance: number}} earliest the best pair so far, as
 * the index of its earlier rule, and its distance in links from the first new rule
 * @param {number} [grownFrom] the position of the first declaration a join gave `link`
 * @return {void}
 */
export declare function earliestPairReaching(sequence: RuleSequence, link: ArenaIndex, resume: ArenaIndex | -1, offset: number, scratch: number[], mergeState: import('./mergeState.js').default, earliest: {
    link: ArenaIndex | -1;
    distance: number;
}, grownFrom?: number): void;
//# sourceMappingURL=pairReach.d.ts.map