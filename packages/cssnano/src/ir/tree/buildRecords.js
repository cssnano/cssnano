/** @import {CSSToken} from '@csstools/css-tokenizer' */
/** @import {TokenizeMode} from '../../values/valueBuffer.js' */
/** @import {TokenLists, TokenListId} from '../tokenLists.js' */
import cssnanoUtils from '#utils';
import { sourceParams, sourceSelector } from '../../utils/sourceText.js';
import { BlockRecords } from '../blockRecords.js';
import { RuleRecord } from '../ruleRecord.js';
import { DeclarationRecord } from '../declarationRecord.js';
import { NO_AT_RULE } from '../atRuleKinds.js';
import {
  AT_RULE_BLOCK,
  AT_RULE_STATEMENT,
  BlockRecord,
  COMMENT,
  DECLARATION,
  NO_PRELUDE,
  NodeEntry,
  STYLESHEET,
} from '../blockRecord.js';
import { takeCommentsAfter } from '../takeCommentsAfter.js';
import { containerContext } from './sameContainer.js';
import { valueListOf, writtenValueListOf } from '../valueList.js';
import { tokenizeMode, tokenizeModeOfKeys } from '../../values/tokenizeMode.js';
import { escapedSpaceOf, separatorOf } from './escapedSpace.js';
import {
  attachStraySemicolons,
  dropSemicolonBefore,
} from './straySemicolons.js';
import { isFollowedByElse } from './conditionalChain.js';
import { atRuleRecord } from './atRuleRecord.js';
import { IgnoredAtRules } from './ignoredAtRules.js';

/** @import {SelectorIds} from '../selectorIds.js' */
const { sourceValue } = cssnanoUtils;

/** The walks recurse once per level; the limit keeps them within the call stack. */
const MAX_NESTING_DEPTH = 512;

/** @import {AtRule, ChildNode, Comment, Container, Declaration, Root, Rule} from 'postcss' */
/** @import {NodeTable} from './nodeTable.js' */
/** @import {DeclarationKeys} from '../declarationKey.js' */
/** @import {ArenaIndex} from '../blockRecord.js' */
/** @import MergeState from '../../merge/rules/mergeState.js' */
/** @import {RunContext} from '../../run/runContext.js' */

/**
 * Builds the records of a stylesheet from its tree, which the window's edits
 * then change. The build is the only code of the window that reads the nodes.
 */

/**
 * @param {ChildNode} node
 * @return {boolean} whether the node holds rules or at-rules
 */
export function isRuleOrAtRule(node) {
  return node.type === 'rule' || node.type === 'atrule';
}

/**
 * Gives a container record the raws its node holds between its prelude or
 * selector and its children, and after them.
 *
 * @param {RuleRecord | BlockRecord} record
 * @param {Rule | AtRule} node
 * @return {void}
 */
function holdContainerRaws(record, node) {
  record.between = node.raws.between ?? null;
  record.after = node.raws.after ?? null;
  record.semicolon = node.raws.semicolon ?? null;
}

/**
 * The tokenizer mode of a declaration's values. The keys fold an escaped name
 * to the name it denotes, but the mode keeps the raw spelling's lowercase, as
 * it always has, so an escaped name keeps the default mode.
 *
 * @param {string} prop the property as written
 * @param {{ unicodeRange: boolean }} keys the keys of the property
 * @return {TokenizeMode | undefined}
 */
function valueModeOf(prop, keys) {
  return prop.includes('\\') ? tokenizeMode(prop) : tokenizeModeOfKeys(keys);
}

/**
 * The record of a declaration of the run's stylesheet.
 *
 * @param {Declaration} node
 * @param {RunContext} context
 * @return {DeclarationRecord}
 */
export function recordDeclaration(node, context) {
  const before = node.raws.before ?? null;
  const important = node.important === true;
  const keys = context.names.keysOf(node.prop);
  const mode = valueModeOf(node.prop, keys);
  const written = writtenValueListOf(node, context, mode, sourceValue(node));
  const valueList = valueListOf(node, context, mode, written);
  const record = new DeclarationRecord(
    before,
    node.prop,
    valueList,
    important,
    keys,
    context.declarations.keyOf(keys.id, valueList, important, before),
    node.raws.between ?? null,
    important ? (node.raws.important ?? null) : null
  );
  record.writtenList = valueList === written ? -1 : written;
  return record;
}

/**
 * Builds the records of a stylesheet from its tree, once per run, and the node
 * of each of their entries. Each child is linked into the chain of its parent,
 * and every rule is a container whose children form its own chain.
 *
 * @param {Root} root
 * @param {RunContext} context the run's state, which gives the tokens and ids the records keep
 * @return {{records: BlockRecords, nodes: NodeTable, misplaced: Set<ArenaIndex>, uncertain: AtRule | undefined}}
 * the records, their nodes, the entries that are invalid or ignored there,
 * in document order, and the first `@import` or `@namespace` that a browser may
 * apply or ignore
 */
export function buildRecords(root, context) {
  const records = new BlockRecords(
    new BlockRecord(STYLESHEET, '', NO_AT_RULE, '', false, NO_PRELUDE),
    context.consistencyChecks,
    context.tokenLists
  );
  const build = new RecordBuild(records, root, context);
  attachStraySemicolons(root);
  records.root.after = root.raws.after ?? null;
  records.root.semicolon = root.raws.semicolon ?? null;
  // The stylesheet's context is the one for no enclosing container.
  records.root.context = containerContext(
    context.declarations,
    -1,
    records.root
  );
  build.fillChildren(records.root, root);
  records.settle();
  // After the build is settled, so that write-back sees these as edits.
  for (const index of build.followedByComment) {
    takeCommentsAfter(records, context, index);
  }
  const { nodes } = build;
  const { misplaced, uncertain } = build.ignored;
  return { records, nodes, misplaced, uncertain };
}

/** The records and the node table that one build fills in document order. */
class RecordBuild {
  /** The nesting level of the container being filled; the stylesheet's is 0. */
  depth = 0;

  /** Whether a style rule encloses the container being filled. */
  nested = false;

  /** @type {ArenaIndex[]} the declarations that a comment follows */
  followedByComment = [];

  ignored = new IgnoredAtRules();

  /**
   * @param {BlockRecords} records
   * @param {Root} root
   * @param {RunContext} context the run's state, which gives the tokens and ids the records keep
   */
  constructor(records, root, context) {
    this.records = records;
    this.context = context;
    /** @type {NodeTable} the node of each entry, by index; the root is entry 0 */
    this.nodes = [root];
  }

  /**
   * Places a child's entry at the end of its container's chain, with its node.
   * An entry takes the next index, which is the next slot of the table.
   *
   * @param {number} container
   * @param {BlockRecord | RuleRecord | DeclarationRecord | NodeEntry} entry
   * @param {ChildNode} node
   */
  place(container, entry, node) {
    this.records.appendEntry(container, entry);
    this.nodes.push(node);
  }

  /**
   * Links each child of a container, which holds its context already, in
   * document order. A rule is linked into its parent, then its children.
   *
   * @param {BlockRecord | RuleRecord} container
   * @param {Container} node the container's node
   * @return {void}
   * @throws {import('postcss').CssSyntaxError} past the nesting limit
   */
  fillChildren(container, node) {
    if (this.depth > MAX_NESTING_DEPTH) {
      throw node.error(
        `Nesting exceeds the limit of ${MAX_NESTING_DEPTH} levels`
      );
    }
    this.depth++;
    // A node a plugin emptied may have no child list, which holds no children.
    const children = /** @type {ChildNode[]} */ (node.nodes ?? []);
    for (let position = 0; position < children.length; position++) {
      const child = children[position];
      const index = /** @type {ArenaIndex} */ (this.nodes.length);
      if (child.type === 'rule') {
        this.#fillRule(container, child);
      } else if (child.type === 'atrule' && child.nodes) {
        this.#fillBlock(container, child, children, position);
      } else if (child.type === 'decl') {
        this.place(
          container.index,
          recordDeclaration(child, this.context),
          child
        );
      } else if (child.type === 'atrule') {
        this.#fillStatement(container, child);
      } else {
        this.#fillComment(container, /** @type {Comment} */ (child));
      }
      if (container.kind === STYLESHEET) {
        this.ignored.judgeTopLevel(
          this.records,
          this.context.tokenLists,
          child,
          index
        );
      }
    }
    this.depth--;
  }

  /**
   * Places a rule in its container, then fills its children. A rule that holds
   * a rule or an at-rule nests, and gets its context.
   *
   * @param {BlockRecord | RuleRecord} container
   * @param {Rule} child
   * @return {void}
   */
  #fillRule(container, child) {
    const { context } = this;
    const { tokenLists, selectorIds } = context;
    const written = sourceSelector(child);
    const space = escapedSpaceOf(written, child.raws.between);
    const writtenList = context.valueIds.selectorListIdOf(
      tokenLists,
      space === '' ? written : written + space
    );
    const writtenTokens = tokenLists.get(writtenList);
    const record = new RuleRecord(
      child.raws.before ?? null,
      selectorIds.idsOfList(tokenLists, writtenTokens)
    );
    record.writtenList = writtenList;
    holdContainerRaws(record, child);
    record.between = separatorOf(child.raws.between, space) ?? null;
    this.place(container.index, record, child);
    if (child.nodes.some(isRuleOrAtRule)) {
      record.context = containerContext(
        context.declarations,
        container.context,
        record
      );
    }
    const { nested } = this;
    this.nested = true;
    this.fillChildren(record, child);
    this.nested = nested;
  }

  /**
   * Places an at-rule block in its container, then fills its children.
   *
   * @param {BlockRecord | RuleRecord} container
   * @param {AtRule} child
   * @param {readonly ChildNode[]} siblings the container's children
   * @param {number} position the at-rule's place among them
   * @return {void}
   */
  #fillBlock(container, child, siblings, position) {
    const { context } = this;
    const space = escapedSpaceOf(sourceParams(child) ?? '', child.raws.between);
    if (this.nested) dropSemicolonBefore(child);
    const nested = /** @type {BlockRecord} */ (
      atRuleRecord(
        context,
        AT_RULE_BLOCK,
        child,
        space,
        isFollowedByElse(siblings, position)
      )
    );
    if (!this.nested) attachStraySemicolons(child);
    holdContainerRaws(nested, child);
    nested.between = separatorOf(child.raws.between, space) ?? null;
    this.ignored.judgeElse(this.records, container.index, nested);
    this.place(container.index, nested, child);
    nested.context = containerContext(
      context.declarations,
      container.context,
      nested
    );
    this.fillChildren(nested, child);
  }

  /**
   * Places an at-rule statement, which has no children, in its container.
   *
   * @param {BlockRecord | RuleRecord} container
   * @param {AtRule} child
   * @return {void}
   */
  #fillStatement(container, child) {
    const space = escapedSpaceOf(sourceParams(child) ?? '', child.raws.between);
    if (this.nested) dropSemicolonBefore(child);
    const entry = /** @type {NodeEntry} */ (
      atRuleRecord(this.context, AT_RULE_STATEMENT, child, space, false)
    );
    entry.between = separatorOf(child.raws.between, space) ?? null;
    this.ignored.judgeElse(this.records, container.index, entry);
    this.place(container.index, entry, child);
  }

  /**
   * Places a comment in its container.
   *
   * @param {BlockRecord | RuleRecord} container
   * @param {Comment} child
   * @return {void}
   */
  #fillComment(container, child) {
    const text = child.text;
    const entry = new NodeEntry(
      COMMENT,
      child.raws.before ?? null,
      NO_AT_RULE,
      '',
      false,
      NO_PRELUDE,
      text,
      cssnanoUtils.isImportantComment(text)
    );
    const { left = '', right = '' } = child.raws;
    entry.written = `/*${left}${text}${right}*/`;
    this.place(container.index, entry, child);
    const { links } = this.records;
    const previous = links.prevSibling(entry.index);
    if (previous !== -1 && this.records.entry(previous).kind === DECLARATION) {
      this.followedByComment.push(previous);
    }
  }
}
