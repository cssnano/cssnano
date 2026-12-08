import {
  AT_RULE_BLOCK,
  COMMENT,
  DECLARATION,
  RULE,
} from '../../ir/blockRecord.js';
import { PASS, WRITES, crossingOf } from './crossing.js';

/** @import {BlockRecords} from '../../ir/blockRecords.js' */
/** @import {BlockRecord, NodeEntry} from '../../ir/blockRecord.js' */
/** @import {DeclarationRecord} from '../../ir/declarationRecord.js' */
/** @import {RuleRecord} from '../../ir/ruleRecord.js' */

/**
 * @param {DeclarationRecord | RuleRecord | BlockRecord | NodeEntry} entry
 * @param {BlockRecords} records
 * @param {(RuleRecord | DeclarationRecord)[]} entries grown in place
 * @return {boolean} see `collectEntries`
 */
function collectFrom(records, entry, entries) {
  if (entry.kind === RULE) {
    entries.push(entry);
    return entry.context === -1
      ? true
      : collectEntries(records, entry, entries);
  }
  if (entry.kind === DECLARATION) {
    entries.push(entry);
    return true;
  }
  if (entry.kind === COMMENT) return true;
  const crossing = crossingOf(entry);
  // A transparent at-rule writes nothing; the move check keeps its order.
  if (crossing === PASS) return true;
  // Only a conditional group's content is modelled; any other at-rule is not.
  if (crossing !== WRITES) return false;
  return entry.kind === AT_RULE_BLOCK
    ? collectEntries(records, entry, entries)
    : true;
}

/**
 * @param {BlockRecords} records
 * @param {BlockRecord | RuleRecord} block the block, or the rule that nests
 * @param {(RuleRecord | DeclarationRecord)[]} entries grown in place
 * @return {boolean} false when the subtree holds an at-rule outside the
 * conditional groups
 */
function collectEntries(records, block, entries) {
  // The declarations of a rule stand in its record, so its block skips them.
  const ruleOwned = block.kind === RULE;
  const { links } = records;
  for (
    let entry = links.firstChild(block.index);
    entry !== -1;
    entry = links.nextSibling(entry)
  ) {
    const item = records.entry(entry);
    if (ruleOwned && item.kind === DECLARATION) continue;
    if (!collectFrom(records, item, entries)) return false;
  }
  return true;
}

/**
 * The rule records and bare declarations of a block at any depth, in
 * document order, or null when the block holds an at-rule whose place in the
 * cascade is not modelled. The answer is not stored, so an edit cannot leave
 * it stale.
 *
 * @param {BlockRecords} records
 * @param {BlockRecord} block
 * @return {(RuleRecord | DeclarationRecord)[] | null}
 */
export function subtreeEntries(records, block) {
  /** @type {(RuleRecord | DeclarationRecord)[]} */
  const entries = [];
  return collectEntries(records, block, entries) ? entries : null;
}
