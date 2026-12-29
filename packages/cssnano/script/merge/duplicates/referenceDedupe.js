/**
 * A frozen copy of `discardDuplicates` as it stood before it moved onto the
 * merge records. It is the differential oracle the
 * mutation suites compare the port with. Its helpers are copied, not
 * imported from the package, into `referenceHelpers.js`. One rule was added
 * since: an at-rule after a stray semicolon has a scope of its own.
 */

import {
  applyChildEdits,
  DeclarationKeys,
  detach,
  isAnonymousLayer,
  isImportantComment,
  step,
} from './referenceHelpers.js';

import { list } from 'postcss';

/** @import {AnyNode, Container, Declaration} from 'postcss' */

// Identical preludes apply their contents under the same condition; other
// at-rules have semantics this plugin does not model.
const conditionalAtRules = new Set(['media', 'supports', 'container']);

/**
 * @typedef {{
 *   declarations: DeclarationKeys,
 *   ids: WeakMap<import('postcss').AnyNode, number>,
 *   layered: Set<number>,
 * }} Interner
 */

/**
 * Declarations already kept in a container, shared by every sibling at-rule
 * whose conditions are identical.
 * @typedef {{
 *   decls?: Map<number, import('postcss').AnyNode>,
 *   ruleDecls?: Map<string, Map<number, import('postcss').AnyNode>>,
 *   children?: Map<string, Scope>,
 * }} Scope
 */

/**
 * @param {DeclarationKeys} declarations
 * @return {Interner}
 */
function createInterner(declarations) {
  return { declarations, ids: new WeakMap(), layered: new Set() };
}

/**
 * @param {string | undefined} value
 * @return {string | undefined}
 */
function trimValue(value) {
  return value ? value.trim() : value;
}

/**
 * Structural id of a node, computed bottom-up from its children. Equal ids
 * mean equal nodes. Ordinary comments share one id; an important comment keeps its text.
 * @param {Interner} interner
 * @param {import('postcss').AnyNode} node
 * @return {number}
 */
function nodeId(interner, node) {
  let id = interner.ids.get(node);
  if (id === undefined) {
    id = computeNodeId(interner, node);
    interner.ids.set(node, id);
  }
  return id;
}

/**
 * @param {Interner} interner
 * @param {import('postcss').AnyNode} node
 * @return {number}
 */
function computeNodeId(interner, node) {
  if (node.type === 'decl') {
    return interner.declarations.keyOf(node);
  }

  let trie = step(interner.declarations.root, node.type);
  let layered = false;
  if (node.type === 'comment') {
    // An important comment is kept by minifiers, so its text tells blocks apart.
    if (isImportantComment(node.text)) trie = step(trie, node.text);
  } else if (node.type === 'rule') {
    trie = step(trie, writtenSelectorKey(node));
  } else if (node.type === 'atrule') {
    trie = step(trie, node.name);
    trie = step(trie, node.params);
    trie = step(trie, trimValue(node.raws.before));
    trie = step(trie, trimValue(node.raws.afterName));
    layered = node.name.toLowerCase() === 'layer';
  }

  // A statement has no block, so it never equals a block with the same prelude.
  const { nodes } = /** @type {{ nodes?: import('postcss').ChildNode[] }} */ (
    node
  );
  if (nodes) {
    trie = step(trie, nodes.length);
    for (const child of nodes) {
      const childId = nodeId(interner, child);
      layered ||= interner.layered.has(childId);
      trie = step(trie, childId);
    }
  }

  const id = interner.declarations.leafOf(trie);
  if (layered) {
    interner.layered.add(id);
  }
  return id;
}

/**
 * @param {Scope} scope
 * @param {string} key
 * @return {Scope}
 */
function childScope(scope, key) {
  const children = (scope.children ??= new Map());
  let child = children.get(key);
  if (!child) {
    child = {};
    children.set(key, child);
  }
  return child;
}

/**
 * The prelude of an at-rule, told apart when a stray semicolon stands before
 * it, for which browsers may drop the at-rule.
 *
 * @param {import('postcss').AtRule} atrule
 * @return {string}
 */
function conditionOf(atrule) {
  const semicolon = atrule.raws.before?.includes(';') ? ';' : '';
  return `${semicolon}${atrule.params}`;
}

/**
 * The key of a rule's selector items as written, so a comment that PostCSS
 * keeps in the selector tells rules apart, as the merge pass's ids do.
 *
 * @param {import('postcss').Rule} rule
 * @return {string}
 */
function writtenSelectorKey(rule) {
  const raw = rule.raws.selector;
  const written =
    raw !== undefined && raw.value === rule.selector ? raw.raw : rule.selector;
  return list.comma(written).join(',');
}

/**
 * @param {import('postcss').Rule} rule
 * @param {Map<string, Map<number, import('postcss').AnyNode>>} seenRuleDecls
 * @param {Interner} interner
 * @return {void}
 */
function dedupeRule(rule, seenRuleDecls, interner) {
  let isSubsequent = true;
  let declMap = seenRuleDecls.get(writtenSelectorKey(rule));
  if (!declMap) {
    isSubsequent = false;
    declMap = new Map();
    seenRuleDecls.set(writtenSelectorKey(rule), declMap);
  }

  let hasContainers = false;

  const { nodes } = rule;
  if (nodes) {
    for (let i = nodes.length - 1; i >= 0; i--) {
      const child = nodes[i];
      if (child.type === 'decl') {
        dedupeDecl(child, declMap, interner);
      } else if (child.type === 'rule' || child.type === 'atrule') {
        hasContainers = true;
      }
    }
  }

  if (isSubsequent && !hasContent(rule)) {
    detach(rule);
  } else if (hasContainers) {
    dedupe(rule, {}, interner);
  } else {
    applyChildEdits(rule);
  }
}

/**
 * @param {import('postcss').Declaration} decl
 * @param {Map<number, import('postcss').AnyNode>} seenDecls
 * @param {Interner} interner
 * @return {void}
 */
function dedupeDecl(decl, seenDecls, interner) {
  const id = interner.declarations.keyOf(decl);
  if (seenDecls.has(id)) {
    detach(decl);
  } else {
    seenDecls.set(id, decl);
  }
}

/**
 * Comments starting with `/*!` are preserved by minifiers, so a container
 * that holds one is not discarded with its emptied contents. Children removed
 * by a pending edit no longer count.
 * @param {import('postcss').Rule | import('postcss').AtRule} container
 * @return {boolean} whether the block holds anything but ordinary comments
 */
function hasContent(container) {
  return Boolean(
    container.nodes?.some(
      (node) =>
        node.parent === container &&
        (node.type !== 'comment' || isImportantComment(node.text))
    )
  );
}

/**
 * @param {import('postcss').AtRule} atrule
 * @param {Map<number, import('postcss').AnyNode>} seenAtRules
 * @param {Scope} scope
 * @param {Interner} interner
 * @return {void}
 */
function dedupeAtRule(atrule, seenAtRules, scope, interner) {
  const name = atrule.name.toLowerCase();
  // Blocks of one named layer form a single layer; anonymous ones are distinct.
  if (name === 'layer') {
    if (atrule.nodes) {
      dedupe(
        atrule,
        isAnonymousLayer(atrule)
          ? {}
          : childScope(scope, `layer\0${conditionOf(atrule)}`),
        interner
      );
    }
    return;
  }

  if (atrule.nodes) {
    if (conditionalAtRules.has(name)) {
      // An emptied conditional group has no effect.
      const hadContent = hasContent(atrule);
      dedupe(
        atrule,
        childScope(scope, `${name}\0${conditionOf(atrule)}`),
        interner
      );
      if (hadContent && !hasContent(atrule)) {
        detach(atrule);
        return;
      }
    } else {
      dedupe(atrule, {}, interner);
    }
  }

  // An imported style sheet may declare layers, so even an identical earlier
  // @import can fix a layer's place in the layer order.
  if (name === 'import') {
    return;
  }

  const id = nodeId(interner, atrule);
  // A block that declares a named layer keeps its place in the layer order.
  if (seenAtRules.has(id) && !interner.layered.has(id)) {
    detach(atrule);
  } else {
    seenAtRules.set(id, atrule);
  }
}

/**
 * @param {import('postcss').AnyNode} node
 * @param {Scope} scope
 * @param {Interner} interner
 * @return {void}
 */
function dedupe(node, scope, interner) {
  const container =
    /** @type {import('postcss').Container<import('postcss').ChildNode>} */ (
      node
    );
  const { nodes } = container;

  if (!nodes || nodes.length === 0) {
    return;
  }

  /** @type {Map<number, import('postcss').AnyNode> | undefined} */
  let seenAtRules;

  // Removals are deferred, so the child list stays fixed during the scan and
  // is rebuilt once at the end.
  for (let i = nodes.length - 1; i >= 0; i--) {
    const child = nodes[i];
    if (!child.parent) {
      continue;
    }

    switch (child.type) {
      case 'decl':
        dedupeDecl(child, (scope.decls ??= new Map()), interner);
        break;
      case 'rule':
        dedupeRule(child, (scope.ruleDecls ??= new Map()), interner);
        break;
      case 'atrule':
        dedupeAtRule(child, (seenAtRules ??= new Map()), scope, interner);
        break;
    }
  }
  applyChildEdits(container);
}

/**
 * Removes duplicate rules, declarations and at-rules from the tree.
 * @param {import('postcss').Root} css
 * @return {void}
 */
export function discardDuplicates(css) {
  dedupe(css, {}, createInterner(new DeclarationKeys()));
}
