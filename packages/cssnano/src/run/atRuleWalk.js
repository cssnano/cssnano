import { tokenize } from '@csstools/css-tokenizer';
import cssnanoUtils from '#utils';
import { writeAfterName, writePreludeList } from '../ir/rawEdits.js';
import { sourceListOf } from '../ir/writtenList.js';
import { startsWithBalancedParen, tightenAfterName } from './afterName.js';
import { foldList } from './plan.js';
import { atRuleEntry } from './prelude.js';
import { removeBetween } from './comments/removeBetween.js';
import {
  replaceComments,
  withoutUnclosedComment,
} from './comments/replaceComments.js';

/** @import {ArenaIndex, BlockRecord, NodeEntry} from '../ir/blockRecord.js' */
/** @import {BlockRecords} from '../ir/blockRecords.js' */
/** @import {RunContext} from './runContext.js' */
/** @import {TokenListId} from '../ir/tokenLists.js' */
/** @import {CommentState} from './comments/commentState.js' */
/** @import {DeclarationPlans} from './declarationWalk.js' */

// Preludes where whitespace between two components cannot change the meaning. In
// others it can: `@import` and unknown at-rules may hold a selector or a name.
const spaceSeparatedPreludes = new Set(['media', 'container']);

/**
 * Removes the comments between an at-rule's name and its prelude. A name that
 * loses every comment keeps one space on each side.
 *
 * @param {BlockRecords} records
 * @param {ArenaIndex} index
 * @param {CommentState} comments
 */
function removeAfterNameComments(records, index, comments) {
  const { afterName } = /** @type {BlockRecord | NodeEntry} */ (
    records.entry(index)
  );
  if (afterName === null || !afterName.includes('/*')) return;
  // The space on each side is added here, so a kept comment brings none.
  const replaced = replaceComments(
    tokenize({ css: afterName }),
    comments.canRemove
  ).trim();
  writeAfterName(records, index, replaced === '' ? ' ' : ` ${replaced} `);
}

/**
 * The id of a prelude without its comments that go. A prelude with queried text
 * loses only an unclosed comment. The cleaned text is interned in the run, with no tokenize mode,
 * as at-rule preludes are.
 *
 * @param {RunContext} run
 * @param {TokenListId} source the id of the prelude as written
 * @param {string} name the at-rule's name
 * @param {CommentState} comments
 * @returns {TokenListId}
 */
function commentFreeIdOf(run, source, name, comments) {
  const tokens = run.tokenLists.get(source);
  const cleaned = run.tokenLists.holdsQueriedText(source)
    ? withoutUnclosedComment(tokens, comments.canRemove)
    : replaceComments(
        tokens,
        comments.canRemove,
        spaceSeparatedPreludes.has(cssnanoUtils.asciiLowerCase(name))
      );
  if (cleaned === undefined) return source;
  return run.valueIds.idOf(run.tokenLists, undefined, cleaned);
}

/**
 * Runs the at-rule part of the walk over one at-rule record, before its
 * children: its comments in the gap before the block and after the name, then
 * its prelude's fold through the plan of its name, and the space after the name
 * once the plan asks for it. The prelude is written only when its id changes.
 * `@charset` has no plan, since its name and encoding are read in the format
 * phase. A prelude that the build gives as empty is not folded.
 *
 * @param {DeclarationPlans} plans
 * @param {BlockRecords} records
 * @param {RunContext} run
 * @param {number} context the context of the at-rule, with the bits of its own name
 * @param {ArenaIndex} index the at-rule's index, a block or a statement
 * @returns {TokenListId} the id of the prelude after the walk
 */
export function visitAtRule(plans, records, run, context, index) {
  const record = /** @type {BlockRecord | NodeEntry} */ (records.entry(index));
  const { comments } = plans;
  if (comments !== null) {
    removeBetween(records, run.tokenLists, index, comments);
    removeAfterNameComments(records, index, comments);
  }
  const source = /** @type {TokenListId} */ (sourceListOf(record));
  let id = source;
  if (comments !== null && run.tokenLists.holdsCommentStart(source)) {
    id = commentFreeIdOf(run, source, record.name, comments);
  }
  let entry;
  if (cssnanoUtils.asciiLowerCase(record.name) !== 'charset') {
    entry = plans.atRules.get(record.name);
    if (entry === undefined) {
      entry = atRuleEntry(plans.stages, record.name);
      plans.atRules.set(record.name, entry);
    }
  }
  const hasPrelude =
    run.tokenLists.textLength(/** @type {TokenListId} */ (record.preludeId)) >
    0;
  let result = id;
  // A style query compares tokens, so a prelude that holds one, or a custom
  // function whose argument it can test, is kept whole.
  if (
    entry !== undefined &&
    entry.plan !== null &&
    hasPrelude &&
    !run.tokenLists.holdsQueriedText(id)
  ) {
    result = foldList(entry, id, context, run, index);
  }
  // PostCSS gives the prelude without its comments, so queried text is written
  // to make the comments part of what the merge compares.
  if (
    result !== source ||
    (record.preludeId !== result && run.tokenLists.holdsQueriedText(result))
  ) {
    writePreludeList(run, record, result);
  }
  if (entry !== undefined && entry.tightens && hasPrelude) {
    const balanced = startsWithBalancedParen(run.tokenLists.get(result));
    tightenAfterName(
      records,
      index,
      run.tokenLists.textLength(result) === 0,
      balanced
    );
  }
  return result;
}
