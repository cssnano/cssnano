import { tokenizeMode } from '../values/tokenizeMode.js';
import { tokensText } from '../values/tokensText.js';
import { COMMENT } from './blockRecord.js';
import { isKeptText } from './keptComments.js';
import { removeUnchecked } from './treeEdits.js';
import { writeValueList } from './valueEdits.js';

/** @import {ArenaIndex, BlockRecord, NodeEntry} from './blockRecord.js' */
/** @import {BlockRecords} from './blockRecords.js' */
/** @import {DeclarationRecord} from './declarationRecord.js' */
/** @import {RuleRecord} from './ruleRecord.js' */
/** @import {RunContext} from '../run/runContext.js' */

/**
 * PostCSS gives the comments at the end of a value as nodes of their own when
 * no semicolon ends the value, but a browser compares them with the rest of
 * kept text. This moves such comments into the value; any other declaration is
 * left alone.
 *
 * @param {BlockRecords} records
 * @param {RunContext} run
 * @param {ArenaIndex} index the index of a declaration that a comment follows
 */
export function takeCommentsAfter(records, run, index) {
  const { links } = records;
  const { important, prop, valueList } = /** @type {DeclarationRecord} */ (
    records.entry(index)
  );
  if (important || !isKeptText(run.tokenLists, valueList, prop)) return;
  const block = /** @type {RuleRecord | BlockRecord} */ (
    records.entry(/** @type {ArenaIndex} */ (links.parentOf(index)))
  );
  if (block.semicolon !== false) return;
  // The raw tells only about the last child, so a later one means a semicolon
  // ended this value.
  let next = links.nextSibling(index);
  while (next !== -1 && records.entry(next).kind === COMMENT) {
    next = links.nextSibling(next);
  }
  if (next !== -1) return;
  let text = tokensText(run.tokenLists.get(valueList));
  for (next = links.nextSibling(index); next !== -1;) {
    const comment = /** @type {NodeEntry} */ (records.entry(next));
    text += (comment.before ?? '') + comment.written;
    removeUnchecked(records, next);
    next = links.nextSibling(index);
  }
  writeValueList(
    records,
    run,
    index,
    run.valueIds.idOf(run.tokenLists, tokenizeMode(prop), text)
  );
}
