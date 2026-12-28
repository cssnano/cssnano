import {
  AT_RULE_BLOCK,
  AT_RULE_STATEMENT,
  COMMENT,
  DECLARATION,
  RULE,
} from '../ir/blockRecord.js';
import { writeContainerContext } from '../ir/arenaEdits.js';
import { removeUnchecked } from '../ir/treeEdits.js';
import { containerContext } from '../ir/tree/sameContainer.js';
import { isDefaultNamespace } from '../plugins/postcss-minify-selectors/lib/isDefaultNamespace.js';
import {
  DEFAULT_NAMESPACE,
  recordContextOf,
  statementContextOf,
  withBit,
} from './context.js';
import { visitAtRule } from './atRuleWalk.js';
import {
  keepBlockEscape,
  keepCommentNewlineEscape,
  ownsCommentsAfter,
  visitDeclaration,
} from './declarationWalk.js';
import { isOutermostOverridable } from './overridable.js';
import { visitRule } from './ruleWalk.js';
import { fillRule } from '../ir/selectorList.js';

/** @import {ArenaIndex} from '../ir/blockRecord.js' */
/** @import {BlockRecords} from '../ir/blockRecords.js' */
/** @import {RunContext} from './runContext.js' */
/** @import {DeclarationPlans} from './declarationWalk.js' */
/** @import {TokenListId} from '../ir/tokenLists.js' */
/** @import {BlockRecord, NodeEntry} from '../ir/blockRecord.js' */
/** @import {RuleRecord} from '../ir/ruleRecord.js' */
/** @import {LonghandRound} from '../merge/longhand/canonicalize.js' */

/**
 * The state of the record walk over one stylesheet: the outermost overridable
 * at-rules it has visited, in document order, and whether a default
 * `@namespace` has been passed.
 */
class RecordWalk {
  /** @type {ArenaIndex[]} */
  found = [];
  /** @type {BlockRecords} */
  #records;
  /** @type {RunContext} */
  #context;
  /** @type {DeclarationPlans | undefined} */
  #plans;
  /** @type {boolean} */
  #defaultNamespace = false;
  /** @type {LonghandRound | undefined} */
  #round;
  /** @type {readonly string[] | undefined} */
  #browsers;

  /**
   * @param {BlockRecords} records
   * @param {RunContext} context
   * @param {DeclarationPlans | undefined} plans what the walk applies to the declarations and rules, when the run has stages
   * @param {LonghandRound | undefined} round the longhand round of the run, whose first pass the walk gives each block it leaves
   * @param {readonly string[] | undefined} browsers the targets of the merge, which the walk folds each rule's summaries for
   */
  constructor(records, context, plans, round, browsers) {
    this.#records = records;
    this.#context = context;
    this.#plans = plans;
    this.#round = round;
    this.#browsers = browsers;
  }

  /**
   * Notes a default `@namespace`, from its prelude as the walk folded it. Rules
   * after it have the default namespace in their fold's context.
   *
   * @param {ArenaIndex} index an at-rule record
   * @param {TokenListId} prelude the id of the prelude after the walk
   */
  #noteNamespace(index, prelude) {
    if (this.#defaultNamespace) return;
    const record = /** @type {BlockRecord | NodeEntry} */ (
      this.#records.entry(index)
    );
    if (record.name !== 'namespace') return;
    if (isDefaultNamespace(this.#context.tokenLists.get(prelude))) {
      this.#defaultNamespace = true;
    }
  }

  /**
   * The context of a container after the walk's edits to it, which its
   * selector or prelude may have changed. A rule that holds no container has
   * no context, and keeps -1.
   *
   * @param {ArenaIndex} index a rule or an at-rule with a block
   * @param {number} parentContext the refreshed context of the container that holds it
   * @returns {number}
   */
  #refreshContext(index, parentContext) {
    const record = /** @type {BlockRecord | RuleRecord} */ (
      this.#records.entry(index)
    );
    if (record.context === -1) return -1;
    const context = containerContext(
      this.#context.declarations,
      parentContext,
      record
    );
    writeContainerContext(record, context);
    return context;
  }

  /**
   * Runs the rule and at-rule part of the walk over a container before its
   * children, then walks the children with the context the container takes.
   *
   * @param {ArenaIndex} index a rule or an at-rule with a block
   * @param {number} context the context the container's parent passes down
   * @param {number} parentContext the refreshed context of the container that holds it
   */
  #walkContainer(index, context, parentContext) {
    const { kind } = this.#records.entry(index);
    const bits = recordContextOf(this.#records, index, context);
    let own = /** @type {BlockRecord | RuleRecord} */ (
      this.#records.entry(index)
    ).context;
    if (this.#plans !== undefined) {
      if (kind === RULE) {
        const foldBits = this.#defaultNamespace
          ? withBit(bits, DEFAULT_NAMESPACE)
          : bits;
        visitRule(this.#plans, this.#records, this.#context, foldBits, index);
      } else {
        const prelude = visitAtRule(
          this.#plans,
          this.#records,
          this.#context,
          bits,
          index
        );
        this.#noteNamespace(index, prelude);
      }
      own = this.#refreshContext(index, parentContext);
    }
    // After the selector is folded, so the summaries read the final selector.
    if (kind === RULE && this.#browsers !== undefined) {
      fillRule(
        /** @type {RuleRecord} */ (this.#records.entry(index)),
        this.#context.tokenLists,
        this.#browsers
      );
    }
    this.walkChildren(index, bits, own);
    if (this.#round !== undefined) this.#round.first(this.#records, index);
  }

  /**
   * Removes a comment node when the comment removal accepts its text. The
   * whitespace it held passes to the next entry, as the removal of a first
   * child of the stylesheet does.
   *
   * @param {ArenaIndex} index a comment entry
   */
  #removeComment(index) {
    const comments = this.#plans?.comments;
    if (comments === null || comments === undefined) return;
    const { text } = /** @type {NodeEntry} */ (this.#records.entry(index));
    if (!comments.canRemove(text)) return;
    keepCommentNewlineEscape(this.#records, this.#context, index);
    removeUnchecked(this.#records, index);
  }

  /**
   * Visits the children of a container in document order, each before its own
   * children. A rule or an at-rule with a block passes its context down, which
   * is computed when the walk enters it.
   *
   * @param {ArenaIndex} container
   * @param {number} context the context of the container
   * @param {number} ownContext the refreshed context of the container, which its children take as their parent's
   * @return {void}
   */
  walkChildren(container, context, ownContext) {
    const records = this.#records;
    const { links } = records;
    for (let entry = links.firstChild(container); entry !== -1;) {
      // Read before the entry is visited, so a visit may remove the entry.
      const next = links.nextSibling(entry);
      if (isOutermostOverridable(records, entry)) this.found.push(entry);
      const { kind } = records.entry(entry);
      if (kind === RULE || kind === AT_RULE_BLOCK) {
        this.#walkContainer(entry, context, ownContext);
      } else if (kind === COMMENT) {
        this.#removeComment(entry);
      } else if (kind === DECLARATION) {
        if (this.#plans === undefined) {
          keepBlockEscape(records, this.#context, entry);
        } else {
          visitDeclaration(this.#plans, records, this.#context, context, entry);
          // Only comments are left, and they are part of this value.
          if (ownsCommentsAfter(records, this.#context, entry)) return;
        }
      } else if (kind === AT_RULE_STATEMENT && this.#plans !== undefined) {
        const prelude = visitAtRule(
          this.#plans,
          records,
          this.#context,
          statementContextOf(records, entry, context),
          entry
        );
        this.#noteNamespace(entry, prelude);
      }
      entry = next;
    }
  }
}

/**
 * The record walk of a stylesheet, in document order: a container before its
 * children. It applies the declaration and selector plans to each declaration
 * and rule, collects the outermost overridable at-rules, which the discard of
 * discardOverridden compares, and computes the context of each container it
 * enters, after the edits to that container. With the merge's targets, it
 * folds each rule's summaries; with a round, it runs the round on each block
 * after the block's children, then on the root's own declarations.
 *
 * @param {BlockRecords} records the build of the stylesheet
 * @param {RunContext} context the run that built the records; its token lists read the values
 * @param {DeclarationPlans} [plans] what the walk applies to the declarations and rules; none applies only the escape at the end of a block, which a merge must keep
 * @param {LonghandRound} [round] the longhand round of the run
 * @param {readonly string[]} [browsers] the targets the merge folds the summaries for; none when the merge is off
 * @return {ArenaIndex[]} the outermost overridable at-rules, in document order
 */
export function walkDown(records, context, plans, round, browsers) {
  const walk = new RecordWalk(records, context, plans, round, browsers);
  // The stylesheet has no parent, so its context is the empty one.
  walk.walkChildren(records.root.index, 0, records.root.context);
  round?.root(records);
  return walk.found;
}
