import { remove } from '../ir/treeEdits.js';

/** @import {ArenaIndex, BlockRecord} from '../ir/blockRecord.js' */
/** @import {BlockRecords} from '../ir/blockRecords.js' */

/**
 * Removes each overridable at-rule that a later one overrides: one with the same
 * name, in containers that apply their content under the same circumstances. The
 * list is read backwards, so the winning rule is seen first. A removal makes no
 * message.
 *
 * Only `@keyframes` is overridable. A later `@counter-style` without valid
 * symbols defines no style, and browsers keep the earlier one.
 *
 * @param {BlockRecords} records
 * @param {readonly ArenaIndex[]} overridable the overridable at-rules, in document order
 * @return {void}
 */
export function discardOverriddenAtRules(records, overridable) {
  const seen = new Set();
  for (let position = overridable.length - 1; position >= 0; position--) {
    const index = overridable[position];
    const { context } = /** @type {BlockRecord} */ (records.entry(index));
    if (seen.has(context)) {
      remove(records, index);
    } else {
      seen.add(context);
    }
  }
}
