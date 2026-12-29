import { BlockDeclarations, RUN_END } from './blockDeclarations.js';
import { holdsImportantComment } from '../../ir/holdsImportantComment.js';
import {
  AT_RULE_BLOCK,
  AT_RULE_STATEMENT,
  DECLARATION,
  RULE,
} from '../../ir/blockRecord.js';
import { tokensText } from '../../values/tokensText.js';
import { keepsRunsApart } from '../../ir/independence.js';
import cssnanoUtils from '#utils';

const { TokenType, endsWithEscapingBackslash, isCSSWhitespace } = cssnanoUtils;

/** @import {CSSToken} from '@csstools/css-tokenizer' */
/** @import {ArenaIndex, BlockRecord, NodeEntry} from '../../ir/blockRecord.js' */
/** @import {BlockRecords} from '../../ir/blockRecords.js' */
/** @import {RuleRecord} from '../../ir/ruleRecord.js' */
/** @import {DeclarationRecord} from '../../ir/declarationRecord.js' */
/** @import {DeclarationItem} from './blockDeclarations.js' */
/** @import {RunContext} from '../../run/runContext.js' */

/**
 * Whether a value ends in the whitespace character after a final backslash.
 * The backslash escapes a space or tab and is an invalid escape before a
 * newline; a reducer that trims the character would let it take what follows.
 *
 * @param {string} value
 * @return {boolean}
 */
function endsInEscapedWhitespace(value) {
  const last = value.length - 1;
  return (
    last > 0 &&
    isCSSWhitespace(value.charCodeAt(last)) &&
    endsWithEscapingBackslash(value, last)
  );
}

/**
 * Whether a value has no component. A browser ignores such a declaration, so
 * it must not override or join another.
 *
 * @param {readonly CSSToken[]} tokens
 * @return {boolean}
 */
function isEmptyValue(tokens) {
  return tokens.every(
    ([type]) => type === TokenType.Whitespace || type === TokenType.Comment
  );
}

/**
 * The item of a declaration record: its text, which the value list spells, and
 * the fields a reducer reads or an edit writes.
 *
 * @param {DeclarationRecord} record
 * @param {RunContext} context
 * @return {DeclarationItem}
 */
export function itemOf(record, context) {
  const tokens = context.tokenLists.get(record.valueList);
  const value = tokensText(tokens);
  return {
    prop: record.prop,
    value,
    tokens,
    important: record.important,
    before: record.before ?? undefined,
    between: record.between ?? undefined,
    importantSpelling: record.importantSpelling ?? undefined,
    inheritedSupport: record.inheritedSupport,
    kept:
      isEmptyValue(tokens) ||
      holdsImportantComment(tokens) ||
      endsInEscapedWhitespace(value),
    removed: false,
    rewritten: false,
    source: -1,
  };
}

/**
 * Whether a child of a block ends a run of declarations: a nested rule with
 * children, or an at-rule, as `endsDeclarationRun` gives for nodes. A bare
 * comment and an empty rule do not by themselves.
 *
 * @param {BlockRecords} records
 * @param {BlockRecord | RuleRecord | DeclarationRecord | NodeEntry} entry
 * @return {boolean}
 */
function endsRun(records, entry) {
  switch (entry.kind) {
    case AT_RULE_BLOCK:
    case AT_RULE_STATEMENT:
      return true;
    case RULE:
      return (
        records.links.firstChild(/** @type {ArenaIndex} */ (entry.index)) !== -1
      );
    default:
      return false;
  }
}

/**
 * Reads the declarations of a block's chain into a list, with the run ends
 * among them. The list holds the declarations' text and tokens; the records
 * are read, not written.
 *
 * @param {BlockRecords} records
 * @param {RunContext} context the run's token lists, which the value lists name
 * @param {ArenaIndex} container the index of the block or rule
 * @return {BlockDeclarations}
 */
export function declarationsFromRecords(records, context, container) {
  /** @type {DeclarationItem[]} */
  const items = [];
  /** @type {number[]} */
  const chain = [];
  /** @type {ArenaIndex[]} */
  const indexes = [];
  for (
    let entry = records.links.firstChild(container);
    entry !== -1;
    entry = records.links.nextSibling(entry)
  ) {
    const record = records.entry(/** @type {ArenaIndex} */ (entry));
    if (record.kind === DECLARATION) {
      const declaration = /** @type {DeclarationRecord} */ (record);
      chain.push(items.length);
      items.push(itemOf(declaration, context));
      indexes.push(/** @type {ArenaIndex} */ (declaration.index));
    } else if (
      endsRun(records, record) ||
      // An empty rule still ends a rule to `revert-rule`.
      (record.kind === RULE && keepsRunsApart(records, container))
    ) {
      chain.push(RUN_END);
    }
  }
  return new BlockDeclarations(items, chain, indexes);
}
