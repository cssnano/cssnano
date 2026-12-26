import type { TokenListId, TokenLists } from '../../ir/tokenLists.js';
import type { DeclarationRecord } from '../../ir/declarationRecord.js';
import type { RuleRecord } from '../../ir/ruleRecord.js';
import type { ArenaIndex } from '../../ir/blockRecord.js';
import type RuleSequence from './ruleSequence.js';
/** @import {DeclarationRecord} from '../../ir/declarationRecord.js' */
/** @import {RuleRecord} from '../../ir/ruleRecord.js' */
/** @import {BlockRecords} from '../../ir/blockRecords.js' */
/** @import {ArenaIndex, BlockRecord} from '../../ir/blockRecord.js' */
/** @import RuleSequence, {Placement} from './ruleSequence.js' */
export declare const SHARING_WINDOW = 10;
/**
 * The selector ids of a pair's shared rule: the first rule's, then those of
 * the second that the first does not list. A selector both rules list is
 * printed once.
 *
 * @param {RuleRecord} first
 * @param {RuleRecord} second
 * @param {Set<TokenListId> | null} listed the ids of `first`, from `firstListedSet`
 * @return {TokenListId[]}
 */
export declare function pairSelectorIds(first: RuleRecord, second: RuleRecord, listed: Set<TokenListId> | null): TokenListId[];
/**
 * The set that the pair helpers test membership with, or null when a scan of
 * `first`'s short list is cheaper. Build it once per pair and pass it on.
 *
 * @param {RuleRecord} first
 * @return {Set<TokenListId> | null}
 */
export declare function firstListedSet(first: RuleRecord): Set<TokenListId> | null;
/**
 * The length of `pairSelectorIds(first, second, listed)` joined by bare commas,
 * without building the list: a pair that does not shorten the output is
 * rejected on this length alone.
 *
 * @param {TokenLists} tokenLists
 * @param {RuleRecord} first
 * @param {RuleRecord} second
 * @param {Set<TokenListId> | null} listed the ids of `first`, from `firstListedSet`
 * @return {number}
 */
export declare function pairListTextLength(tokenLists: TokenLists, first: RuleRecord, second: RuleRecord, listed: Set<TokenListId> | null): number;
export type Follower = {
    /**
     * the index of the rule, which the rewrite edits before it reads the rule again
     */
    rule: ArenaIndex;
    /**
     * the arena indices of the declarations where it repeats the shared declarations
     */
    claimed: Set<ArenaIndex>;
};
export type Group = {
    /**
     * the rules that join the shared rule
     */
    followers: Follower[];
    /**
     * the ids of the selectors they add to it, in order
     */
    addedIds: TokenListId[];
};
/**
 * The rules after the pair that join the shared rule: the prefix of the rules
 * that repeat every shared declaration which shortens the output most. A rule
 * that does not pay for its selector may still be worth it for the ones after
 * it.
 *
 * Each rule hands its shared declarations up to the shared rule, across the
 * leftovers of the rules before it, so the run ends at a rule that cannot
 * cross them, or whose leftover sets a shared property and so blocks every
 * rule after it. What a rule saves follows from lengths alone, so those
 * checks run only for a prefix that would pay.
 *
 * @param {RuleRecord} first
 * @param {ArenaIndex} second the index of the later rule of the pair
 * @param {DeclarationRecord[]} shared the shared declarations, in their order in `first`
 * @param {Set<ArenaIndex>} claimedIndices the arena indices of the declarations of `second` that repeat them
 * @param {number} sharedBytes
 * @param {number} prefixed the bytes of the shared declarations a later plugin may remove
 * @param {number} delta how much the pair alone lengthens the output
 * @param {import('./mergeState.js').default} mergeState
 * @param {RuleSequence} sequence
 * @return {Group | null}
 */
export declare function findGroup(first: RuleRecord, second: ArenaIndex, shared: DeclarationRecord[], claimedIndices: Set<ArenaIndex>, sharedBytes: number, prefixed: number, delta: number, mergeState: import('./mergeState.js').default, sequence: RuleSequence): Group | null;
//# sourceMappingURL=sharedRuleGroup.d.ts.map