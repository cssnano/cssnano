import cssnanoUtils from '#utils';
import {
  atRuleKindOf,
  CONDITIONAL_CHAIN,
  mayPrecedeElse,
} from '../atRuleKinds.js';
import {
  AT_RULE_BLOCK,
  AT_RULE_STATEMENT,
  COMMENT,
  DECLARATION,
  RULE,
  STYLESHEET,
} from '../blockRecord.js';
import { tokensText } from '../../values/tokensText.js';
import { nodeOf } from './nodeTable.js';
import { isRuleOrAtRule } from './buildRecords.js';
import { recordNameOf } from './atRuleRecord.js';
import { selectorItemsOf } from '../selectorItems.js';
import { differs } from './writeBack.js';
import { sourceParams, sourceSelector } from '../../utils/sourceText.js';
import { summariesHold } from '../selectorReads.js';
import { isKeptAsWritten } from '../keptComments.js';
import { escapedSpaceOf, separatorOf } from './escapedSpace.js';

/** @import {CSSToken} from '@csstools/css-tokenizer' */
/** @import {AtRule, ChildNode, Declaration, Root, Rule} from 'postcss' */
/** @import {BlockRecords} from '../blockRecords.js' */
/** @import {NodeTable} from './nodeTable.js' */
/** @import {DeclarationRecord} from '../declarationRecord.js' */
/** @import {BlockRecord as Block, NodeEntry} from '../blockRecord.js' */
/** @import {ContainerRecord} from './writeBack.js' */
/** @import {RuleRecord} from '../ruleRecord.js' */
/** @import {TokenListId, TokenLists} from '../tokenLists.js' */

const { sourceValue } = cssnanoUtils;

/**
 * The character that a block's separator gives its prelude, as the build took
 * it: the escaped space that the written prelude ends in.
 *
 * @param {AtRule} node
 * @return {string}
 */
function blockSpaceOf(node) {
  return escapedSpaceOf(sourceParams(node) ?? '', node.raws.between);
}

/**
 * The separator a record of a rule or block holds, which excludes the escaped
 * space that its head holds, so the node's separator minus that character.
 *
 * @param {RuleRecord | Block | NodeEntry} record
 * @param {ChildNode} node
 * @return {string | undefined}
 */
function recordBetweenOf(record, node) {
  const raws = /** @type {{between?: string}} */ (node.raws);
  if (record.kind === RULE) {
    return separatorOf(
      raws.between,
      escapedSpaceOf(sourceSelector(/** @type {Rule} */ (node)), raws.between)
    );
  }
  if (record.kind === AT_RULE_BLOCK || record.kind === AT_RULE_STATEMENT) {
    return separatorOf(
      raws.between,
      blockSpaceOf(/** @type {AtRule} */ (node))
    );
  }
  return raws.between;
}

const OUT_OF_STEP = 'block record out of step with the tree';
const STALE = 'stale declarations of a rule record';
const SUMMARIES = 'stored summaries of a rule differ from the fold of its ids';

/**
 * Whether a declaration record describes the declaration node it stands for, in
 * the facts a record keeps, the spellings of its colon and important flag included.
 * A value list with a comment that must stay, or one that ends a hex escape,
 * spells the value as written; any other spells the node's value.
 *
 * @param {TokenLists} tokenLists
 * @param {DeclarationRecord} record
 * @param {ChildNode | Root | undefined} node the node the record stands for
 * @return {boolean}
 */
function describesNode(tokenLists, record, node) {
  const declaration = /** @type {Declaration} */ (node);
  const important = declaration.important === true;
  const list = tokenLists.get(record.valueList);
  const spelled = isKeptAsWritten(tokenLists, record.valueList, record.prop)
    ? sourceValue(declaration)
    : declaration.value;
  return (
    record.prop === declaration.prop &&
    tokensText(list) === spelled &&
    record.important === important &&
    record.between === (declaration.raws.between ?? null) &&
    record.importantSpelling ===
      (important ? (declaration.raws.important ?? null) : null)
  );
}

/**
 * Throws when an at-rule record names another kind, name or prelude than the
 * at-rule the tree holds. The prelude is compared as its list's text, which is
 * the one written when a style query compares it.
 *
 * @param {NodeTable} nodes
 * @param {TokenLists} tokenLists
 * @param {Block | NodeEntry} entry
 * @return {void}
 */
function checkAtRuleFacts(nodes, tokenLists, entry) {
  const node = /** @type {AtRule} */ (nodeOf(nodes, entry.index));
  if (node.type !== 'atrule') return;
  const name = recordNameOf(node.name);
  const space = blockSpaceOf(node);
  const preludeId = /** @type {TokenListId} */ (entry.preludeId);
  // Such a prelude is its own identity, and so has no written list.
  const asWritten =
    entry.writtenList === -1 && tokenLists.holdsQueriedText(preludeId);
  const kind = atRuleKindOf(name);
  // The build moves an at-rule that an `@else` follows into its chain.
  const chained =
    entry.atRuleKind === CONDITIONAL_CHAIN &&
    mayPrecedeElse(kind, entry.kind === AT_RULE_BLOCK);
  if (
    (entry.atRuleKind !== kind && !chained) ||
    entry.name !== name ||
    tokensText(tokenLists.get(preludeId)) !==
      ((asWritten ? sourceParams(node) : node.params) ?? '') + space ||
    (entry.writtenList !== -1 &&
      tokensText(tokenLists.get(entry.writtenList)) !==
        sourceParams(node) + space)
  ) {
    throw new Error(OUT_OF_STEP);
  }
}

/**
 * Throws when a declaration's written list does not spell the value its node
 * holds as written. A declaration with no written list has nothing to check.
 *
 * @param {TokenLists} tokenLists
 * @param {DeclarationRecord} record
 * @param {ChildNode | Root | undefined} node
 * @return {void}
 */
function checkWrittenValue(tokenLists, record, node) {
  if (
    record.writtenList !== -1 &&
    tokensText(tokenLists.get(record.writtenList)) !==
      sourceValue(/** @type {Declaration} */ (node))
  ) {
    throw new Error(STALE);
  }
}

/**
 * Throws when a record holds a raw of its node's container or at-rule that the
 * node does not print. A field that is null has nothing to check.
 *
 * @param {RuleRecord | Block | NodeEntry} record
 * @param {ChildNode} node
 * @return {void}
 */
function checkRawsOf(record, node) {
  const raws =
    /** @type {{between?: string, after?: string, semicolon?: boolean, afterName?: string}} */ (
      node.raws
    );
  if (
    record.between !== null &&
    recordBetweenOf(record, node) !== record.between
  ) {
    throw new Error(STALE);
  }
  if (
    'after' in record &&
    record.after !== null &&
    raws.after !== record.after
  ) {
    throw new Error(STALE);
  }
  if (
    'semicolon' in record &&
    record.semicolon !== null &&
    raws.semicolon !== record.semicolon
  ) {
    throw new Error(STALE);
  }
  if (
    'afterName' in record &&
    record.afterName !== null &&
    raws.afterName !== record.afterName
  ) {
    throw new Error(STALE);
  }
}

/**
 * Throws when a rule's ids do not spell the items of its node's selector list:
 * the list of each id spells the item at its place.
 *
 * @param {TokenLists} tokenLists
 * @param {RuleRecord} record
 * @param {Rule} rule
 * @return {void}
 */
function checkRuleSelectors(tokenLists, record, rule) {
  const written = sourceSelector(rule);
  const head = written + escapedSpaceOf(written, rule.raws.between);
  const items = selectorItemsOf(cssnanoUtils.tokens(head));
  const { selectorIds } = record;
  if (selectorIds.length !== items.length) throw new Error(OUT_OF_STEP);
  if (
    record.writtenList !== -1 &&
    tokensText(tokenLists.get(record.writtenList)) !== head
  ) {
    throw new Error(OUT_OF_STEP);
  }
  for (let at = 0; at < items.length; at++) {
    if (tokensText(tokenLists.get(selectorIds[at])) !== items[at]) {
      throw new Error(OUT_OF_STEP);
    }
  }
}

/**
 * Throws when the record of a rule is not linked in the container that holds
 * it, does not nest exactly when the tree's rule holds rules or at-rules, or
 * its selectors differ from the tree's.
 *
 * @param {BlockRecords} records
 * @param {NodeTable} nodes
 * @param {TokenLists} tokenLists
 * @param {ContainerRecord} block the container whose chain holds the rule
 * @param {RuleRecord} record
 * @return {void}
 */
function checkRuleRecord(records, nodes, tokenLists, block, record) {
  const rule = /** @type {Rule} */ (nodeOf(nodes, record.index));
  if (records.links.parentOf(record.index) !== block.index) {
    throw new Error(OUT_OF_STEP);
  }
  const nests = record.context !== -1;
  if (nests !== rule.nodes.some(isRuleOrAtRule)) {
    throw new Error(OUT_OF_STEP);
  }
  checkRuleSelectors(tokenLists, record, rule);
  checkBlockRecord(records, nodes, tokenLists, record);
}

/**
 * Throws when the live children of a container are not the nodes it holds, and
 * checks the rule records and nested blocks its chain links. A plain rule's
 * declarations must also describe their nodes, and its children must be its
 * nodes' children.
 *
 * @param {BlockRecords} records
 * @param {NodeTable} nodes
 * @param {TokenLists} tokenLists
 * @param {ContainerRecord} block
 * @return {void}
 */
function checkBlockRecord(records, nodes, tokenLists, block) {
  if (differs(records, nodes, block)) throw new Error(OUT_OF_STEP);
  checkRawsOf(block, /** @type {ChildNode} */ (nodeOf(nodes, block.index)));
  const plain = block.kind === RULE && block.context === -1;
  for (
    let entry = records.links.firstChild(block.index);
    entry !== -1;
    entry = records.links.nextSibling(entry)
  ) {
    const item = records.entry(entry);
    const expected = item.before;
    if (
      expected !== null &&
      /** @type {ChildNode} */ (nodeOf(nodes, entry)).raws.before !== expected
    ) {
      throw new Error(STALE);
    }
    if (item.kind !== DECLARATION) {
      checkRawsOf(item, /** @type {ChildNode} */ (nodeOf(nodes, entry)));
    } else {
      checkWrittenValue(tokenLists, item, nodeOf(nodes, entry));
    }
    if (item.kind === RULE) {
      checkRuleRecord(records, nodes, tokenLists, block, item);
    } else if (item.kind === STYLESHEET || item.kind === AT_RULE_BLOCK) {
      checkAtRuleFacts(nodes, tokenLists, item);
      checkBlockRecord(records, nodes, tokenLists, item);
    } else {
      if (item.kind === COMMENT || item.kind === AT_RULE_STATEMENT) {
        checkAtRuleFacts(nodes, tokenLists, item);
      }
      if (plain) {
        if (
          item.kind === DECLARATION &&
          !describesNode(tokenLists, item, nodeOf(nodes, item.index))
        ) {
          throw new Error(STALE);
        }
        if (
          /** @type {ChildNode} */ (nodeOf(nodes, entry)).parent !==
          nodeOf(nodes, block.index)
        ) {
          throw new Error(OUT_OF_STEP);
        }
      }
    }
  }
}

/**
 * Under consistency checks, throws when the records and the tree disagree:
 * each container must hold the nodes it holds, in order, each rule must
 * stand in the slot its record names, and its selectors must spell the tree's.
 * Writes nothing.
 *
 * @param {BlockRecords} records
 * @param {NodeTable} nodes
 * @param {TokenLists} tokenLists the run's token lists, which the ids name
 * @param {readonly string[]} browsers the target browsers, which the summaries fold
 * @param {boolean} [folded] whether the run folded the summaries of the rules; the check reads them only then
 * @return {void}
 */
export function assertRecordsMatchTree(
  records,
  nodes,
  tokenLists,
  browsers,
  folded = true
) {
  if (!records.consistencyChecks) return;
  checkBlockRecord(records, nodes, tokenLists, records.root);
  if (folded && !summariesHold(records, tokenLists, browsers)) {
    throw new Error(SUMMARIES);
  }
}
