import {
  AT_RULE_BLOCK,
  AT_RULE_STATEMENT,
  COMMENT,
  CONDITIONAL_GROUP,
  DECLARATION,
  IMPORT,
  isRuleOrAtRuleKind,
  LAYER,
  RULE,
  STYLESHEET,
} from '../../ir/blockRecord.js';
import { removeUnchecked } from '../../ir/treeEdits.js';
import { declarationsOf } from '../../ir/blockChildren.js';
import {
  dependentDeclarations,
  keepsRunsApart,
  separatesRuns,
} from '../../ir/independence.js';
import { commentId, containerId, statementId } from '../../ir/structuralIds.js';

/** @import {BlockRecord, NodeEntry} from '../../ir/blockRecord.js' */
/** @import {DeclarationRecord} from '../../ir/declarationRecord.js' */
/** @import {RuleRecord} from '../../ir/ruleRecord.js' */
/** @import {BlockRecords} from '../../ir/blockRecords.js' */
/** @import {RunContext} from '../../run/runContext.js' */
/** @import {DeclarationKeys} from '../../ir/declarationKey.js' */
/** @import {TokenLists} from '../../ir/tokenLists.js' */

// The entry was removed; a kept entry returns its structural id, or 0 when no
// ancestor needs one.
const REMOVED = -1;

/**
 * Declarations already kept in a container, shared by the sibling at-rules
 * whose conditions are identical.
 * @typedef {{
 *   decls?: Set<number>,
 *   ruleDecls?: Map<string, Set<number>>,
 *   children?: Map<number, Scope>,
 * }} Scope
 */

/**
 * @typedef {{
 *   records: BlockRecords,
 *   tokenLists: TokenLists,
 *   keys: DeclarationKeys,
 *   layered: Set<number>,
 * }} Run
 */

/**
 * @param {BlockRecord | RuleRecord | NodeEntry | DeclarationRecord} entry
 * @return {boolean} whether the entry is a rule or an at-rule
 */
function isRuleOrAtRule(entry) {
  return isRuleOrAtRuleKind(entry.kind);
}

/**
 * Whether a container keeps anything but ordinary comments.
 *
 * @param {Run} run
 * @param {BlockRecord | RuleRecord} container
 * @return {boolean}
 */
function hasContent(run, container) {
  const { records } = run;
  for (
    let index = records.links.firstChild(container.index);
    index !== -1;
    index = records.links.nextSibling(index)
  ) {
    const entry = records.entry(index);
    if (entry.kind !== COMMENT || entry.important) {
      return true;
    }
  }
  return false;
}

/**
 * The declarations of a container that a rollback ties to the rest of it. Such
 * a copy is neither dropped nor taken as the reason to drop another.
 *
 * @param {Run} run
 * @param {BlockRecord | RuleRecord} container
 * @return {Set<DeclarationRecord> | null} null when there is none
 */
function tiedDeclarations({ records, tokenLists }, container) {
  return keepsRunsApart(records, tokenLists, container.index)
    ? dependentDeclarations(
        tokenLists,
        declarationsOf(records, container.index)
      )
    : null;
}

/**
 * @param {Scope} scope
 * @param {number} context the context of a block, which names its scope
 * @return {Scope}
 */
function childScope(scope, context) {
  const children = (scope.children ??= new Map());
  let child = children.get(context);
  if (!child) {
    child = {};
    children.set(context, child);
  }
  return child;
}

/**
 * Dedupes the entries of a container, back to front, against the scope of the
 * container. Each entry is read before it is handled, so a removal is safe.
 *
 * @param {Run} run
 * @param {BlockRecord | RuleRecord} container
 * @param {Scope} scope
 * @param {boolean} wantIds whether an ancestor needs the ids of the kept entries
 * @return {number[] | undefined} the ids of the kept entries, back to front, when `wantIds`
 */
function dedupeEntries(run, container, scope, wantIds) {
  const { records } = run;
  const { links } = records;
  /** @type {number[] | undefined} */
  const ids = wantIds ? [] : undefined;
  /** @type {Set<number> | undefined} */
  let seenAtRules;
  const tied = tiedDeclarations(run, container);
  // A node between two runs that must stay apart stays. This walk goes
  // backward, so none does before it has kept a declaration.
  const apart = tied !== null;
  let keptDeclaration = false;
  for (let index = links.lastChild(container.index); index !== -1;) {
    const prev = links.prevSibling(index);
    const entry = records.entry(index);
    const separates = keptDeclaration && separatesRuns(records, index);
    let id;
    if (entry.kind === DECLARATION) {
      id = tied?.has(entry) ? entry.id : dedupeDeclaration(run, entry, scope);
      keptDeclaration ||= apart && id !== REMOVED;
    } else if (entry.kind === RULE) {
      id = dedupeRule(run, entry, scope, wantIds, separates);
    } else if (entry.kind === STYLESHEET || entry.kind === AT_RULE_BLOCK) {
      seenAtRules ??= new Set();
      id = dedupeBlock(run, entry, scope, seenAtRules, wantIds, separates);
    } else if (entry.kind === COMMENT || entry.kind === AT_RULE_STATEMENT) {
      id = dedupeNode(
        run,
        entry,
        (seenAtRules ??= new Set()),
        wantIds,
        separates
      );
    }
    if (ids && id !== undefined && id !== REMOVED) ids.push(id);
    index = prev;
  }
  return ids;
}

/**
 * @param {Run} run
 * @param {DeclarationRecord} entry
 * @param {Scope} scope
 * @return {number} the declaration's id, or REMOVED
 */
function dedupeDeclaration(run, entry, scope) {
  const { id } = entry;
  const seen = (scope.decls ??= new Set());
  if (seen.has(id)) {
    removeUnchecked(run.records, entry.index);
    return REMOVED;
  }
  seen.add(id);
  return id;
}

/**
 * A rule first dedupes its declarations against the rules of its selector in
 * the scope. Then, when it nests, it dedupes its children against a scope of
 * its own.
 *
 * @param {Run} run
 * @param {RuleRecord} rule
 * @param {Scope} scope
 * @param {boolean} wantIds
 * @param {boolean} separates whether the rule separates runs that must stay apart
 * @return {number}
 */
function dedupeRule(run, rule, scope, wantIds, separates) {
  const { records } = run;
  const { links } = records;
  // The ids of a selector list spell it one way, so spacing around commas is not a difference.
  const listKey = rule.selectorIds.join(',');
  const ruleDecls = (scope.ruleDecls ??= new Map());
  let declMap = ruleDecls.get(listKey);
  const isSubsequent = declMap !== undefined;
  if (!declMap) {
    declMap = new Set();
    ruleDecls.set(listKey, declMap);
  }

  let hasContainers = false;
  const tied = tiedDeclarations(run, rule);
  for (let index = links.lastChild(rule.index); index !== -1;) {
    const prev = links.prevSibling(index);
    const entry = records.entry(index);
    if (entry.kind === DECLARATION) {
      if (!tied?.has(entry)) {
        if (declMap.has(entry.id)) removeUnchecked(records, entry.index);
        else declMap.add(entry.id);
      }
    } else if (isRuleOrAtRule(entry)) {
      hasContainers = true;
    }
    index = prev;
  }

  if (isSubsequent && !separates && !hasContent(run, rule)) {
    removeUnchecked(records, rule.index);
    return REMOVED;
  }

  if (!hasContainers && !wantIds) return 0;
  // The second walk visits the declarations too; the ones that survived the
  // first are distinct or tied, so it removes none of them.
  const childIds = dedupeEntries(run, rule, {}, wantIds);
  return wantIds && childIds
    ? containerId(run.keys, run.layered, rule, childIds)
    : 0;
}

/**
 * An at-rule with a block. Blocks of one named layer form a single layer, and
 * a layer is never removed as a duplicate. Other blocks compare by their ids.
 *
 * @param {Run} run
 * @param {BlockRecord} block
 * @param {Scope} scope
 * @param {Set<number>} seenAtRules the ids of the kept at-rules of the container
 * @param {boolean} wantIds
 * @param {boolean} separates whether the block separates runs that must stay apart
 * @return {number}
 */
function dedupeBlock(run, block, scope, seenAtRules, wantIds, separates) {
  if (block.atRuleKind === LAYER) {
    const ids = dedupeEntries(
      run,
      block,
      childScope(scope, block.context),
      wantIds
    );
    return wantIds && ids ? containerId(run.keys, run.layered, block, ids) : 0;
  }

  // Identical preludes apply their contents under the same condition; other
  // at-rules have semantics this plugin does not model.
  if (block.atRuleKind === CONDITIONAL_GROUP) {
    // An emptied conditional group has no effect.
    const hadContent = hasContent(run, block);
    const ids = dedupeEntries(
      run,
      block,
      childScope(scope, block.context),
      true
    );
    if (hadContent && !separates && !hasContent(run, block)) {
      removeUnchecked(run.records, block.index);
      return REMOVED;
    }
    return keepAtRule(run, block, ids, seenAtRules, separates);
  }

  const ids = dedupeEntries(run, block, {}, true);
  // An imported style sheet may declare layers, so even an identical earlier
  // @import can fix a layer's place in the layer order.
  if (block.atRuleKind === IMPORT)
    return wantIds && ids ? containerId(run.keys, run.layered, block, ids) : 0;
  return keepAtRule(run, block, ids, seenAtRules, separates);
}

/**
 * Removes a block at-rule that repeats an earlier one in its container, unless
 * it declares a layer, or keeps its id for the entries before it.
 *
 * @param {Run} run
 * @param {BlockRecord} block
 * @param {number[] | undefined} ids the ids of its kept entries, back to front
 * @param {Set<number>} seenAtRules
 * @param {boolean} separates whether the entry separates runs that must stay apart
 * @return {number}
 */
function keepAtRule(run, block, ids, seenAtRules, separates) {
  const id = containerId(run.keys, run.layered, block, ids ?? []);
  if (!separates && seenAtRules.has(id) && !run.layered.has(id)) {
    removeUnchecked(run.records, block.index);
    return REMOVED;
  }
  seenAtRules.add(id);
  return id;
}

/**
 * A comment, or a statement at-rule, which has no block.
 *
 * @param {Run} run
 * @param {NodeEntry} entry
 * @param {Set<number>} seenAtRules
 * @param {boolean} wantIds
 * @param {boolean} separates whether the entry separates runs that must stay apart
 * @return {number}
 */
function dedupeNode(run, entry, seenAtRules, wantIds, separates) {
  if (entry.kind === COMMENT) {
    return wantIds ? commentId(run.keys, entry.text) : 0;
  }
  if (entry.kind !== AT_RULE_STATEMENT) return 0;
  // A statement layer is never removed, and an @import is kept too.
  if (entry.atRuleKind === LAYER || entry.atRuleKind === IMPORT) {
    return wantIds ? statementId(run.keys, run.layered, entry) : 0;
  }
  const id = statementId(run.keys, run.layered, entry);
  if (!separates && seenAtRules.has(id) && !run.layered.has(id)) {
    removeUnchecked(run.records, entry.index);
    return REMOVED;
  }
  seenAtRules.add(id);
  return id;
}

/**
 * Removes duplicate rules, declarations and at-rules from the records. Each
 * removal takes effect in the records at once; write-back writes them out.
 *
 * @param {BlockRecords} records
 * @param {readonly string[]} _browsers unused: dedupe does not depend on the targets
 * @param {RunContext} context the run's state, whose ids the records use
 * @return {void}
 */
export function discardDuplicates(records, _browsers, context) {
  dedupeEntries(
    {
      records,
      tokenLists: context.tokenLists,
      keys: context.declarations,
      layered: new Set(),
    },
    records.root,
    {},
    false
  );
}
