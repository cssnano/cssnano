import {
  AT_RULE_BLOCK,
  AT_RULE_STATEMENT,
  DECLARATION,
  RULE,
} from '../../ir/blockRecord.js';
import { keepsRunsApart, separatesRuns } from '../../ir/independence.js';
import { propertyNameKey } from '../../ir/propertyName.js';
import { remove, removeUnchecked } from '../../ir/treeEdits.js';
import { parseLayerNames } from '../../values/layerNames.js';
import { isBlankTokens } from '../../values/tokensText.js';

/** @import {BlockRecords} from '../../ir/blockRecords.js' */
/** @import {BlockRecord, NodeEntry} from '../../ir/blockRecord.js' */
/** @import {DeclarationRecord} from '../../ir/declarationRecord.js' */
/** @import {RuleRecord} from '../../ir/ruleRecord.js' */
/** @import {RunContext} from '../../run/runContext.js' */
/** @import {TokenListId} from '../../ir/tokenLists.js' */
/** @import {ArenaIndex} from '../../ir/blockRecord.js' */

/** The name that the discardEmpty messages carry. */
export const DISCARD_PLUGIN = 'postcss-discard-empty';

/**
 * The descriptors whose value may be empty: `initial-value` of `@property` and
 * `result` of `@function`. Leaving one out means the guaranteed-invalid value
 * instead. No property has these names, so the at-rule need not be checked.
 */
const EMPTY_VALUE_DESCRIPTORS = new Set(['initial-value', 'result']);

/**
 * A per-entry transform that shares the discard walk. `enter` runs before the
 * children of a rule or an at-rule block, and `visit` on each kept entry after
 * its children, with whether it separates runs of declarations that must stay
 * apart.
 *
 * @typedef {{enter(index: ArenaIndex): void, visit(index: ArenaIndex, separates: boolean): void}} EntryVisitor
 */

/**
 * Whether an entry is empty, as its PostCSS node is: a declaration with no value,
 * a rule with no selector, a block or rule with no children, an at-rule with no
 * prelude and no children, or a redundant named layer.
 *
 * @param {RunContext} context
 * @param {BlockRecord | NodeEntry | RuleRecord | DeclarationRecord} record
 * @param {number} childCount the live children of a rule or block; 0 otherwise
 * @param {boolean} isLayer whether the entry is a layer at-rule
 * @param {boolean} isRedundantLayer whether the entry is a named layer that declares nothing new
 * @param {boolean} separates whether the entry separates runs of declarations
 * that must stay apart, so that it stays
 * @return {boolean}
 */
function shouldDiscard(
  context,
  record,
  childCount,
  isLayer,
  isRedundantLayer,
  separates
) {
  if (separates) return false;
  const { tokenLists } = context;
  if (record.kind === DECLARATION) {
    return (
      isBlankTokens(tokenLists.get(record.valueList)) &&
      !record.keys.custom &&
      !EMPTY_VALUE_DESCRIPTORS.has(propertyNameKey(record.prop))
    );
  }
  if (record.kind === RULE) {
    return (
      record.selectorIds.every((id) => isBlankTokens(tokenLists.get(id))) ||
      (childCount === 0 && !isLayer) ||
      isRedundantLayer
    );
  }
  if (record.kind === AT_RULE_BLOCK || record.kind === AT_RULE_STATEMENT) {
    const hasChildren = record.kind === AT_RULE_BLOCK;
    const emptyPrelude = isBlankTokens(
      tokenLists.get(
        /** @type {TokenListId} */ (
          /** @type {BlockRecord | NodeEntry} */ (record).preludeId
        )
      )
    );
    return (
      (hasChildren && childCount === 0 && !isLayer) ||
      isRedundantLayer ||
      (emptyPrelude && (!hasChildren || childCount === 0))
    );
  }
  return false;
}

/**
 * Whether an entry is a layer at-rule.
 *
 * @param {{kind: number, name?: string}} record
 * @return {boolean}
 */
function isLayerRecord(record) {
  return (
    (record.kind === AT_RULE_BLOCK || record.kind === AT_RULE_STATEMENT) &&
    record.name === 'layer'
  );
}

/**
 * The last declaration of a container that the walk will keep: an empty one
 * ends no run.
 *
 * @param {RunContext} context
 * @param {BlockRecords} records
 * @param {ArenaIndex} container
 * @return {ArenaIndex | -1}
 */
function lastKeptDeclaration(context, records, container) {
  const { links } = records;
  let index = links.lastChild(container);
  while (index !== -1) {
    const record = records.entry(index);
    if (
      record.kind === DECLARATION &&
      !shouldDiscard(context, record, 0, false, false, false)
    ) {
      break;
    }
    index = links.prevSibling(index);
  }
  return index;
}

/**
 * The walk of a stylesheet's records that discards the empty entries.
 * Post-order: each entry's children are visited before the entry, and a kept
 * entry is visited after them. The layers each open condition declares live
 * in a struct, not in closures.
 */
class DiscardWalk {
  /** @type {BlockRecords} */
  records;

  /** @type {RunContext} */
  context;

  /** @type {EntryVisitor | undefined} */
  visitor;

  /**
   * Layer ids declared in each open condition, outermost (top level) first.
   * A set is created on first use; most conditions declare no layer.
   * @type {(Set<number> | undefined)[]}
   */
  scopes = [];

  /**
   * The sublayer ids of each layer by name segment, indexed by layer id. Id 0
   * is the top level.
   * @type {(Map<string, number> | undefined)[]}
   */
  sublayers = [undefined];

  /**
   * @param {BlockRecords} records
   * @param {RunContext} context
   * @param {EntryVisitor | undefined} visitor
   */
  constructor(records, context, visitor) {
    this.records = records;
    this.context = context;
    this.visitor = visitor;
  }

  /** @return {number} the id of a layer that no other layer shares */
  addLayer() {
    return this.sublayers.push(undefined) - 1;
  }

  /**
   * @param {number} parentId
   * @param {string} segment
   * @return {number} the id of the parent's sublayer of that name
   */
  sublayerId(parentId, segment) {
    const ids = (this.sublayers[parentId] ??= new Map());
    let id = ids.get(segment);
    if (id === undefined) {
      id = this.addLayer();
      ids.set(segment, id);
    }
    return id;
  }

  /**
   * @param {number} parentId
   * @param {readonly string[]} name
   * @return {number} the id of the layer a name reaches from its parent
   */
  layerId(parentId, name) {
    let id = parentId;
    for (const segment of name) id = this.sublayerId(id, segment);
    return id;
  }

  /**
   * @param {number} layerId
   * @return {boolean}
   */
  isDeclared(layerId) {
    return this.scopes.some((scope) => scope?.has(layerId));
  }

  /**
   * Naming `a.b` also creates its parent `a` (CSS Cascade 5), so every prefix
   * of the path becomes declared.
   *
   * @param {number} parentId
   * @param {readonly string[]} name
   * @return {void}
   */
  declare(parentId, name) {
    let id = parentId;
    for (const segment of name) {
      id = this.sublayerId(id, segment);
      (this.scopes[this.scopes.length - 1] ??= new Set()).add(id);
    }
  }

  /**
   * Visits each child of a container in turn. The next sibling is read before
   * a child is visited, since a discard unlinks the child.
   *
   * @param {ArenaIndex} container
   * @param {boolean} isLayer layers are transparent to conditions
   * @param {number} layerId
   * @return {void}
   */
  walkChildren(container, isLayer, layerId) {
    if (!isLayer) this.scopes.push(undefined);
    const { links } = this.records;
    const apart = keepsRunsApart(
      this.records,
      this.context.tokenLists,
      container
    );
    // Nothing after the last declaration can separate two runs.
    const last = apart
      ? lastKeptDeclaration(this.context, this.records, container)
      : -1;
    let beforeLast = apart;
    for (let entry = links.firstChild(container); entry !== -1;) {
      const next = links.nextSibling(entry);
      if (entry === last) beforeLast = false;
      this.discardEmpty(
        entry,
        layerId,
        beforeLast && separatesRuns(this.records, entry)
      );
      entry = next;
    }
    if (!isLayer) this.scopes.pop();
  }

  /**
   * Enters a rule or an at-rule block, then visits its children.
   *
   * @param {ArenaIndex} index
   * @param {boolean} isLayer
   * @param {number} layerId
   * @return {void}
   */
  walkBlock(index, isLayer, layerId) {
    if (this.visitor) this.visitor.enter(index);
    this.walkChildren(index, isLayer, layerId);
  }

  /**
   * @param {ArenaIndex} index
   * @param {number} parentId id of the enclosing layer, 0 outside layers
   * @param {boolean} separates whether the entry separates runs of
   * declarations that must stay apart
   * @return {void}
   */
  discardEmpty(index, parentId, separates) {
    const { records, context } = this;
    const record = records.entry(index);
    const hasChildren = record.kind === RULE || record.kind === AT_RULE_BLOCK;
    const isLayer = isLayerRecord(record);
    // A block takes one name; an unnamed or invalid block gets an id of its
    // own.
    const names = isLayer
      ? parseLayerNames(
          context.tokenLists.get(
            /** @type {TokenListId} */ (
              /** @type {BlockRecord | NodeEntry} */ (record).preludeId
            )
          )
        )
      : undefined;
    const name = hasChildren && names?.length === 1 ? names[0] : undefined;
    let layerId = parentId;

    if (isLayer && hasChildren) {
      layerId = name ? this.layerId(parentId, name) : this.addLayer();
    } else if (names) {
      // `@layer a, b.c;` fixes the order of each listed layer.
      for (const listed of names) this.declare(parentId, listed);
    }

    if (hasChildren) this.walkBlock(index, isLayer, layerId);

    const childCount = hasChildren ? records.links.childCount(index) : 0;
    const isRedundantLayer =
      name !== undefined && childCount === 0 && this.isDeclared(layerId);

    if (
      shouldDiscard(
        context,
        record,
        childCount,
        isLayer,
        isRedundantLayer,
        separates
      )
    ) {
      removeUnchecked(records, index);
      context.messages.push({ index, type: 'removal', plugin: DISCARD_PLUGIN });
    } else {
      if (name !== undefined) this.declare(parentId, name);
      if (this.visitor) this.visitor.visit(index, separates);
    }
  }
}

/**
 * Discards the empty entries of the stylesheet, and records each removal as a
 * message. `visitor` runs on each kept entry, after its children, so another
 * per-entry transform can share this walk.
 *
 * @param {BlockRecords} records
 * @param {RunContext} context
 * @param {EntryVisitor} [visitor]
 * @return {void}
 */
export function discardEmptyRecords(records, context, visitor) {
  new DiscardWalk(records, context, visitor).walkChildren(
    records.root.index,
    false,
    0
  );
}

/**
 * Removes an entry that a transform no longer needs, then each ancestor the
 * removal empties, reporting each ancestor. An emptied named layer stays: it may
 * fix the order of its layer.
 *
 * @param {BlockRecords} records
 * @param {RunContext} context
 * @param {ArenaIndex} index
 * @return {void}
 */
export function removeAndDiscardEmptiedRecords(records, context, index) {
  const { links } = records;
  const { tokenLists } = context;
  let parent = links.parentOf(index);
  if (!remove(records, tokenLists, index)) return;
  while (parent !== -1) {
    const record = records.entry(parent);
    if (record.kind !== RULE && record.kind !== AT_RULE_BLOCK) break;
    const isLayer = isLayerRecord(record);
    const next = links.parentOf(parent);
    if (
      !shouldDiscard(
        context,
        record,
        links.childCount(parent),
        isLayer,
        false,
        // `remove` checks whether the entry separates runs.
        false
      ) ||
      !remove(records, tokenLists, /** @type {ArenaIndex} */ (parent))
    ) {
      break;
    }
    context.messages.push({
      index: parent,
      type: 'removal',
      plugin: DISCARD_PLUGIN,
    });
    parent = next;
  }
}
