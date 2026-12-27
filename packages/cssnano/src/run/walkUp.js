import { createRecordSymbolLists, recordSymbolVisit } from './symbolLists.js';
import { AT_RULE_BLOCK, RULE } from '../ir/blockRecord.js';
import { visitEntriesInOrder } from '../ir/visitEntries.js';
import { uniqueRuleSelectors } from '../plugins/postcss-unique-selectors/uniqueSelectors.js';
import { fillRule } from '../ir/selectorList.js';
import {
  createCharsetScan,
  charsetVisit,
  decideCharset,
  rescanNonAscii,
} from '../plugins/postcss-normalize-charset/charset.js';
import {
  discardEmptyRecords,
  removeAndDiscardEmptiedRecords,
} from '../plugins/postcss-discard-empty/discardRecords.js';
import { remove } from '../ir/treeEdits.js';
import { normalizeEntry } from '../plugins/postcss-normalize-whitespace/lib/normalizeRaws.js';
import { writeRootAfter } from '../ir/rawEdits.js';
import { separatesDependentRuns } from '../ir/independence.js';

/** @import {ArenaIndex} from '../ir/blockRecord.js' */
/** @import {BlockRecords} from '../ir/blockRecords.js' */
/** @import {RunState} from './runDriver.js' */
/** @import {RunPlan} from './hostPlan.js' */
/** @import {CharsetScan} from '../plugins/postcss-normalize-charset/charset.js' */
/** @import {RunContext} from './runContext.js' */
/** @import {LonghandRound} from '../merge/longhand/canonicalize.js' */
/** @import {RecordSymbolLists} from './symbolLists.js' */

/**
 * The walk up over the records, before the end of the run. It holds what the
 * walk reads and edits for one stylesheet: which transforms are on, the symbol
 * lists, the charset scan and the browsers. Each entry gets `enter`, then
 * `visit`: `visit` runs normalizeWhitespace, uniqueSelectors, the symbol lists
 * and the charset scan, in that order, when each is on.
 */
class WalkUp {
  /** @type {BlockRecords} */
  #records;
  /** @type {RunContext} */
  #context;
  /** @type {boolean} */
  #normalize;
  /** @type {boolean} */
  #unique;
  /** @type {readonly string[] | undefined} */
  #browsers;
  /** @type {RecordSymbolLists | undefined} */
  #lists;
  /** @type {CharsetScan} */
  #scan;
  /** @type {boolean} */
  #charset;
  /** @type {LonghandRound | undefined} */
  #round;

  /**
   * @param {RunState} state the build of the stylesheet, after the merge transforms
   * @param {RunPlan} plan the transforms of the run
   * @param {readonly string[] | undefined} browsers the targets the merge folded the summaries for
   * @param {LonghandRound | undefined} round the longhand round of the run, whose second pass the walk gives each block it enters
   */
  constructor(state, plan, browsers, round) {
    this.#round = round;
    this.#records = state.records;
    this.#context = state.context;
    this.#normalize = plan.normalizeWhitespace !== undefined;
    this.#unique = plan.uniqueSelectors !== undefined;
    this.#browsers = browsers;
    this.#lists =
      plan.symbols.length > 0 ? createRecordSymbolLists() : undefined;
    this.#scan = createCharsetScan(this.#lists !== undefined);
    this.#charset = plan.normalizeCharset !== undefined;
  }

  /**
   * Whether any visit runs, so a walk without discardEmpty can be skipped.
   *
   * @return {boolean}
   */
  get active() {
    return (
      this.#normalize ||
      this.#unique ||
      this.#lists !== undefined ||
      this.#charset ||
      this.#round !== undefined
    );
  }

  /**
   * The lists the symbol transforms read, when any is on.
   *
   * @return {RecordSymbolLists | undefined}
   */
  get lists() {
    return this.#lists;
  }

  /**
   * The charset scan, which the charset decision reads after the walk.
   *
   * @return {CharsetScan}
   */
  get scan() {
    return this.#scan;
  }

  /**
   * Runs the second round on a block the walk enters, before the block's
   * children and before its visit. The round skips a block the build and merge
   * left unchanged.
   *
   * @param {ArenaIndex} index
   * @return {void}
   */
  enter(index) {
    const records = this.#records;
    const { kind } = records.entry(index);
    if (this.#round && (kind === RULE || kind === AT_RULE_BLOCK)) {
      this.#round.second(records, index);
    }
  }

  /**
   * @param {ArenaIndex} index
   * @param {boolean} separates whether the entry separates runs of
   * declarations that must stay apart
   * @return {void}
   */
  visit(index, separates) {
    const records = this.#records;
    const context = this.#context;
    const { tokenLists } = context;
    if (this.#normalize) {
      normalizeEntry(records, tokenLists, index);
    }
    if (this.#unique) {
      const changed = uniqueRuleSelectors(records, context, index);
      // Folded summaries follow the ids the dedupe wrote, when the merge folded them.
      if (changed && this.#browsers) {
        fillRule(
          /** @type {import('../ir/ruleRecord.js').RuleRecord} */ (
            records.entry(index)
          ),
          tokenLists,
          this.#browsers
        );
      }
    }
    if (this.#lists) recordSymbolVisit(records, tokenLists, this.#lists, index);
    if (this.#charset) {
      charsetVisit(records, context, index, this.#scan, separates);
    }
  }
}

/**
 * The walk up over the records, before the end of the run. The per-entry
 * transforms share one walk: normalizeWhitespace visits each entry, the symbol
 * lists and the charset scan collect what the later stage reads. With discardEmpty
 * on, the walk is post-order and discards empty entries; otherwise it is pre-order.
 * After the walk, the symbol transforms run in order over the lists, and then the
 * charset decision, all before the end writes the records.
 *
 * @param {RunState} state the build of the stylesheet, after the merge transforms
 * @param {RunPlan} plan the transforms of the run; its symbols run in entry order
 * @param {readonly string[]} [browsers] the targets the merge folded the summaries for; absent when it did not
 * @param {LonghandRound} [round] the longhand round of the run, whose second pass runs on each block the walk reaches
 * @return {void}
 */
export function walkUp(state, plan, browsers, round) {
  const { records, context } = state;
  round?.root(records);
  // The stylesheet's trailing whitespace is removed with the rest of the raws.
  if (plan.normalizeWhitespace !== undefined) writeRootAfter(records, '');
  const walk = new WalkUp(state, plan, browsers, round);
  if (plan.discardEmpty !== undefined) {
    discardEmptyRecords(records, context, walk);
  } else if (walk.active) {
    visitEntriesInOrder(records, records.root.index, (index) => {
      walk.enter(index);
      walk.visit(
        index,
        separatesDependentRuns(records, context.tokenLists, index)
      );
    });
  }
  const { lists } = walk;
  if (lists) {
    /** @type {(index: ArenaIndex) => void} */
    const discard =
      plan.discardEmpty !== undefined
        ? (index) => removeAndDiscardEmptiedRecords(records, context, index)
        : (index) => {
            remove(records, context.tokenLists, index);
          };
    for (const { transform, options } of plan.symbols) {
      transform(lists, options, discard, records, context);
    }
  }
  const charsetOptions = plan.normalizeCharset;
  if (charsetOptions) {
    if (lists) rescanNonAscii(records, context, walk.scan);
    decideCharset(
      records,
      context,
      walk.scan,
      /** @type {{add?: boolean}} */ (charsetOptions)
    );
  }
}
