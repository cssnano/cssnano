import {
  mergeMatchingDeclarations,
  mergeMatchingSelectors,
  mergeSharedDeclarations,
} from './merge.js';
import { assertSweepLowers, sweepPotential } from './sweepPotential.js';
import { earliestPairReaching } from './pairReach.js';
import RuleSequence from './ruleSequence.js';
import { joinBenefit, mergeBenefit, NO_BENEFIT } from './mergeBenefit.js';
import { declarationKeys } from '../../ir/declarationCache.js';
import { hasSameSelectors } from '../../ir/selectorReads.js';

/** @import {ArenaIndex} from '../../ir/blockRecord.js' */
/** @import {RuleRecord} from '../../ir/ruleRecord.js' */
/** @import {BlockRecord} from '../../ir/blockRecord.js' */
/** @import MergeState from './mergeState.js' */
/** @import {Placement} from './ruleSequence.js' */

/**
 * Measures the reach of each rule of `rules`, the new rules of one slot.
 * `offset` counts the rules the sweep visited before them, from the first one.
 *
 * @param {RuleSequence} sequence
 * @param {ArenaIndex[]} rules
 * @param {ArenaIndex | -1} resume
 * @param {number} offset
 * @param {number[]} scratch
 * @param {MergeState} mergeState
 * @param {{link: ArenaIndex | -1, distance: number}} earliest
 * @param {number} [grownFrom]
 * @return {number} the offset after the last rule of `rules`
 */
function reachRules(
  sequence,
  rules,
  resume,
  offset,
  scratch,
  mergeState,
  earliest,
  grownFrom
) {
  for (let index = 0; index < rules.length; index++) {
    earliestPairReaching(
      sequence,
      rules[index],
      resume,
      offset + index,
      scratch,
      mergeState,
      earliest,
      grownFrom
    );
  }
  return offset + rules.length;
}

/**
 * Asserts under checks that `rules` follow `previous` in the sequence, the
 * first of them following nothing but `replacement`.
 *
 * @param {RuleSequence} sequence
 * @param {ArenaIndex[]} rules
 * @param {ArenaIndex | -1} replacement
 * @param {ArenaIndex | -1} previous the last rule checked, -1 before the first
 * @return {ArenaIndex | -1} the last rule checked
 */
function checkPlacedRules(sequence, rules, replacement, previous) {
  let last = previous;
  for (const rule of rules) {
    const expected = last === -1 ? replacement : sequence.nextOf(last);
    if (rule !== expected) {
      throw new Error('a placed rule is not linked after the rule before it');
    }
    last = rule;
  }
  return last;
}

/**
 * Merges neighboring rules in left-to-right sweeps, trying the pair that
 * shares the most declarations first and the earlier pair on a tie. That
 * approximates merging the best pair of the whole stylesheet first. The two
 * orders give the same output on the framework corpus but not on every input.
 *
 * Termination: a rewrite either writes fewer declarations, writes as many in
 * fewer rules, or moves a rule into the parent of an earlier rule with an
 * equivalent parent, and replacements stay where they are. Neither the
 * counts nor the positions can recur, so the sweeps stop once one moves no
 * rule. The length is no measure: sharing declarations is judged by the
 * minified length, which source whitespace can contradict.
 *
 * No bound on the sweeps in terms of the number of rules is proved, per call
 * or in total. The most measured in one call is 2 (see
 * `perf/merge/rules/loopCounts.js`): no input was found in which a
 * move in one sweep unblocks a move in the next.
 *
 * @param {MergeState} mergeState its records are the stylesheet the sweep rewrites
 * @return {void}
 */
export default function runScan(mergeState) {
  new RuleSweeps(mergeState).run();
}

/**
 * The state that the sweeps of one `runScan` share.
 *
 * The sweep skips a pair only while its outcome is known. Any rewrite can make
 * an unmergeable pair mergeable. A join of one selector only adds declarations,
 * so it keeps tied pairs tied, and only what it added (`grownFrom`) can affect
 * earlier pairs.
 */
class RuleSweeps {
  /** @param {MergeState} mergeState its records are the stylesheet the sweep rewrites */
  constructor(mergeState) {
    this.mergeState = mergeState;
    // Pairs that passed `canMerge` as the best candidate but rewrote nothing;
    // they are skipped until another rewrite can change the outcome.
    /** @type {Map<number, number>} */
    this.unmergeablePairs = new Map();
    // Pairs of one selector that a rollback keeps apart. Their rules stay tied
    // while they only gain declarations, so only another rewrite clears them.
    /** @type {Map<number, number>} */
    this.tiedPairs = new Map();
    /** @type {number[]} */
    this.scratch = [];
    /** @type {{link: ArenaIndex | -1, distance: number}} */
    this.earliest = { link: -1, distance: 0 };
  }

  /**
   * @param {number} index
   * @return {RuleRecord}
   */
  rule(index) {
    return /** @type {RuleRecord} */ (this.mergeState.records.rule(index));
  }

  /**
   * @param {RuleSequence} sequence
   * @param {ArenaIndex} first
   * @param {ArenaIndex} second
   * @return {boolean} whether the sweep may try to merge the pair
   */
  mayTry(sequence, first, second) {
    return (
      sequence.sameSegment(first, second) &&
      this.unmergeablePairs.get(first) !== second
    );
  }

  /**
   * @param {RuleSequence} sequence
   * @param {ArenaIndex} first
   * @param {ArenaIndex} second
   * @return {number}
   */
  pairBenefit(sequence, first, second) {
    return this.mayTry(sequence, first, second)
      ? mergeBenefit(this.mergeState, first, second)
      : NO_BENEFIT;
  }

  /**
   * Whether joining `second` with the rule after it outranks the pair, which
   * can at most share every declaration of `second`. What the pair shares then
   * need not be counted.
   *
   * @param {RuleSequence} sequence
   * @param {ArenaIndex} first
   * @param {ArenaIndex} second
   * @return {boolean}
   */
  outrankedByNext(sequence, first, second) {
    const { records } = this.mergeState;
    const third = sequence.nextOf(second);
    return (
      third !== -1 &&
      this.mayTry(sequence, second, third) &&
      joinBenefit(records, second, third) >
        declarationKeys(records, second).kept.length &&
      (!hasSameSelectors(records, first, second) ||
        this.tiedPairs.get(first) === second)
    );
  }

  /**
   * @param {RuleSequence} sequence
   * @param {ArenaIndex} first
   * @param {ArenaIndex} second
   * @return {{placement: Placement, moved: boolean} | null} the rules that
   * now stand in place of the pair, or null when nothing changed
   */
  mergePair(sequence, first, second) {
    const { mergeState } = this;
    const a = this.rule(first);
    const b = this.rule(second);
    if (
      !mergeState.canMerge(
        a,
        b,
        mergeState.records.links.parentOf(a.index),
        mergeState.records.links.parentOf(b.index)
      )
    ) {
      return null;
    }
    const moved = sequence.moveIntoParent(mergeState.records, first, second);
    let placement = mergeMatchingDeclarations(a, b, mergeState);
    if (!placement) {
      const joined = mergeMatchingSelectors(a, b, mergeState);
      // Its rule only gained declarations, so the tied pairs stay tied.
      if (joined) return { placement: joined, moved };
      if (hasSameSelectors(mergeState.records, first, second)) {
        this.tiedPairs.set(first, second);
      }
      placement = mergeSharedDeclarations(a, b, mergeState, second, sequence);
    }
    if (placement || moved) this.tiedPairs.clear();
    if (placement) return { placement, moved };
    return moved
      ? { placement: { first: [a.index], second: [b.index] }, moved }
      : null;
  }

  /**
   * The rule where the sweep resumes after a rewrite. The normal resume point
   * is the lookahead, the rule before the new rules, or the first new rule.
   * The rewrite can also change a pair before it, up to the reach of a group
   * (see `earliestPairReaching`), so the sweep resumes at the earliest such pair.
   *
   * @param {RuleSequence} sequence
   * @param {ArenaIndex | -1} replacement the first of the new rules
   * @param {Placement} placement
   * @param {ArenaIndex | -1} lookaheadStart a rule before the replaced pair, -1 for none,
   * since the lookahead moves past it
   * @return {ArenaIndex | -1}
   */
  resumeAfter(sequence, replacement, placement, lookaheadStart) {
    const { mergeState, scratch, earliest } = this;
    const before = sequence.prevOf(replacement);
    let resume = replacement;
    if (lookaheadStart !== -1) {
      resume = lookaheadStart;
    } else if (before !== -1) {
      resume = before;
    }
    earliest.link = -1;
    const { first, second, following = [], grownFrom } = placement;
    let offset = reachRules(
      sequence,
      first,
      resume,
      0,
      scratch,
      mergeState,
      earliest,
      grownFrom
    );
    offset = reachRules(
      sequence,
      second,
      resume,
      offset,
      scratch,
      mergeState,
      earliest
    );
    for (const rules of following) {
      offset = reachRules(
        sequence,
        rules,
        resume,
        offset,
        scratch,
        mergeState,
        earliest
      );
    }
    if (mergeState.records.consistencyChecks) {
      let last = checkPlacedRules(sequence, first, replacement, -1);
      last = checkPlacedRules(sequence, second, replacement, last);
      for (const rules of following) {
        last = checkPlacedRules(sequence, rules, replacement, last);
      }
    }
    return earliest.link === -1 ? resume : earliest.link;
  }

  /** Sweeps until one moves no rule. */
  run() {
    const { mergeState, unmergeablePairs } = this;
    let moved;
    do {
      moved = false;
      const before = mergeState.records.consistencyChecks
        ? sweepPotential(mergeState.records, null)
        : null;
      const sequence = new RuleSequence(mergeState.records);
      let current = sequence.head;
      /** @type {ArenaIndex | -1} */
      let lookaheadStart = -1;
      for (
        let second = sequence.nextOf(current);
        current !== -1 && second !== -1;
        second = sequence.nextOf(current)
      ) {
        let benefit = this.outrankedByNext(sequence, current, second)
          ? // The most the pair can share.
            declarationKeys(mergeState.records, second).kept.length
          : this.pairBenefit(sequence, current, second);
        // Move on to the next pair while it shares strictly more declarations,
        // then come back to `lookaheadStart` so the skipped pairs are tried.
        for (
          let third = sequence.nextOf(second);
          third !== -1;
          third = sequence.nextOf(second)
        ) {
          const ahead = this.pairBenefit(sequence, second, third);
          if (ahead <= benefit) break;
          if (lookaheadStart === -1) lookaheadStart = current;
          current = second;
          second = third;
          benefit = ahead;
        }
        const merged =
          benefit === NO_BENEFIT
            ? null
            : this.mergePair(sequence, current, second);
        if (!merged) {
          if (lookaheadStart !== -1 && benefit !== NO_BENEFIT) {
            unmergeablePairs.set(current, second);
            current = lookaheadStart;
          } else {
            current = second;
          }
          lookaheadStart = -1;
          continue;
        }
        moved ||= merged.moved;
        unmergeablePairs.clear();
        const replacement = sequence.replacePair(
          mergeState.records,
          current,
          merged.placement
        );
        current = this.resumeAfter(
          sequence,
          replacement,
          merged.placement,
          lookaheadStart
        );
        lookaheadStart = -1;
      }
      if (before) {
        assertSweepLowers(
          before.potential,
          sweepPotential(mergeState.records, before.numbers).potential,
          moved
        );
      }
      // A move changes which rules share a parent, so rules the sweep already
      // passed may now merge.
    } while (moved);
  }
}
