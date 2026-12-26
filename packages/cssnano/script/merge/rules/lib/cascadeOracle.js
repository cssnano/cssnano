import postcss from 'postcss';
import { directionOf, ownsProperty, styleOf } from './cascadeProperties.js';
import { compileSelector, elements } from './cascadeElements.js';

export { directionOf, elements, ownsProperty, styleOf };

/** @import {ChildNode, Container} from 'postcss' */
/** @import {CompiledSelector, Element} from './cascadeElements.js' */

/**
 * @typedef {{print?: boolean, direction?: 'ltr' | 'rtl'}} Environment
 * @typedef {{children: LayerNode[], named: Map<string, LayerNode>, rank: number}} LayerNode
 * @typedef {{selectors: CompiledSelector[], prop: string, value: string, important: boolean, layer: LayerNode, segment: number, order: number, rule: number}} CascadedDeclaration
 */

// At-rules whose blocks style no element, so the cascade skips them and no
// merge decision about them needs checking. Prefixed spellings of the same
// names read as these too.
const styleFreeNames = new Set([
  'color-profile',
  'counter-style',
  'font-face',
  'font-feature-values',
  'font-palette-values',
  'keyframes',
  'page',
  'position-try',
  'property',
  'view-transition',
  'viewport',
]);

/** @return {LayerNode} */
function newLayer() {
  return { children: [], named: new Map(), rank: -1 };
}

/**
 * The layer a dotted name names under `parent`. Each name on the way is
 * declared the first time it appears, so `a.b` declares `a` before `a.b`.
 *
 * @param {LayerNode} parent
 * @param {string} name
 * @return {LayerNode}
 */
function namedLayer(parent, name) {
  let node = parent;
  for (const part of name.split('.')) {
    let child = node.named.get(part);
    if (!child) {
      child = newLayer();
      node.named.set(part, child);
      node.children.push(child);
    }
    node = child;
  }
  return node;
}

/**
 * Numbers the layers of the tree so that each layer's sublayers rank below
 * its own declarations, which form a layer of their own after them. The
 * unlayered declarations are the root's own, so they rank last.
 *
 * @param {LayerNode} root
 * @return {number} the number of layers in the tree
 */
function rankLayers(root) {
  let count = 0;
  /** @param {LayerNode} node */
  const visit = (node) => {
    for (const child of node.children) visit(child);
    node.rank = count++;
  };
  visit(root);
  return count;
}

/**
 * A stylesheet's declarations that apply in the environment, with the layer
 * tree and the unknown at-rules, which are boundaries a merge may not cross.
 *
 * An unknown at-rule is a boundary when it is a statement or holds something
 * besides comments: its block is not styled. Its text, with whitespace
 * removed, is recorded in order.
 *
 * @param {string} css
 * @param {Environment} environment
 * @return {{declarations: CascadedDeclaration[], layerCount: number, boundaries: string[]}}
 */
function collectCascade(css, environment) {
  /** @type {CascadedDeclaration[]} */
  const declarations = [];
  /** @type {string[]} */
  const boundaries = [];
  // Declarations seen when the last boundary began.
  let boundaryStart = 0;
  const root = newLayer();
  // Each run of declarations is a rule of its own to `revert-rule`.
  let runs = 0;

  /**
   * The declarations that `container` holds directly, for the elements of
   * `selectors`. A nested rule or at-rule ends a run.
   *
   * @param {Container} container
   * @param {CompiledSelector[]} selectors
   * @param {LayerNode} layer
   */
  const visitStyle = (container, selectors, layer) => {
    let run = 0;
    for (const node of /** @type {ChildNode[]} */ (container.nodes ?? [])) {
      if (node.type === 'decl') {
        run ||= ++runs;
        declarations.push({
          selectors,
          prop: node.prop,
          value: node.value,
          important: node.important,
          layer,
          segment: boundaries.length,
          order: declarations.length,
          rule: run,
        });
        continue;
      }
      if (node.type === 'comment') continue;
      run = 0;
      if (node.type === 'atrule') {
        visitNestedAtRule(node, selectors, layer);
      } else if (node.nodes.length > 0) {
        throw new Error('nested style rule outside the generated grammar');
      }
    }
  };
  /**
   * @param {import('postcss').AtRule} node
   * @param {CompiledSelector[]} selectors
   * @param {LayerNode} layer
   */
  const visitNestedAtRule = (node, selectors, layer) => {
    if (!node.nodes || node.nodes.length === 0) return;
    if (styleFreeNames.has(node.name)) return;
    if (node.name !== 'media' || node.params !== 'print') {
      throw new Error(`nested at-rule outside the grammar: @${node.name}`);
    }
    if (environment.print) visitStyle(node, selectors, layer);
  };
  /** @param {Container} container @param {LayerNode} layer */
  const visit = (container, layer) => {
    for (const node of /** @type {ChildNode[]} */ (container.nodes ?? [])) {
      if (node.type === 'rule') {
        visitStyle(node, node.selectors.map(compileSelector), layer);
      } else if (node.type === 'atrule') {
        visitAtRule(node, layer);
      }
    }
  };
  /**
   * `@scope (root)`, whose own declarations match the root with no
   * specificity.
   *
   * @param {import('postcss').AtRule} node
   * @param {LayerNode} layer
   */
  const visitScope = (node, layer) => {
    const { matches } = compileSelector(node.params.slice(1, -1).trim());
    visitStyle(node, [{ matches, specificity: 0 }], layer);
  };
  /** @param {import('postcss').AtRule} node @param {LayerNode} layer */
  const visitAtRule = (node, layer) => {
    const name = node.name.toLowerCase();
    const base = name.replace(/^-[a-z0-9_]+-/v, '');
    if (styleFreeNames.has(base)) return;
    if (name === 'layer') {
      if (!node.nodes) {
        for (const part of node.params.split(',')) {
          namedLayer(layer, part.trim());
        }
      } else {
        const layerName = node.params.trim();
        const inner =
          layerName === ''
            ? anonymousLayer(layer)
            : namedLayer(layer, layerName);
        visit(node, inner);
      }
      return;
    }
    if (name === 'media') {
      if (node.params !== 'print')
        throw new Error(`at-rule outside the generated grammar: @${name}`);
      if (environment.print) visit(node, layer);
      return;
    }
    if (name === 'supports') {
      visit(node, layer);
      return;
    }
    if (name === 'scope') {
      visitScope(node, layer);
      return;
    }
    if (name === 'container') {
      throw new Error(`at-rule outside the generated grammar: @${name}`);
    }
    const isStatement = !node.nodes;
    const hasContent =
      node.nodes?.some((child) => child.type !== 'comment') ?? false;
    if (isStatement || hasContent) {
      const text = `${name}${node.params.replaceAll(/\s+/gv, '')}`;
      // Two boundaries of one text with no declaration between them are one
      // boundary: a merge may join their contents.
      if (boundaries.at(-1) === text && boundaryStart === declarations.length)
        return;
      boundaries.push(text);
      boundaryStart = declarations.length;
    }
  };
  visit(postcss.parse(css), root);
  return {
    declarations,
    layerCount: rankLayers(root),
    boundaries,
  };
}

/**
 * A layer block with no name: a layer of its own, ranked where it appears.
 *
 * @param {LayerNode} parent
 * @return {LayerNode}
 */
function anonymousLayer(parent) {
  const node = newLayer();
  parent.children.push(node);
  return node;
}

/**
 * The cascade sort key: origin importance, then layer, then specificity,
 * then source order. Unlayered normal declarations beat layered ones and
 * later layers beat earlier ones; important declarations reverse the whole
 * layer order.
 *
 * @param {CascadedDeclaration} declaration
 * @param {number} specificity
 * @param {number} layerCount
 * @return {number[]}
 */
function cascadeKey(declaration, specificity, layerCount) {
  const rank = declaration.layer.rank;
  return [
    declaration.important ? 1 : 0,
    declaration.important ? layerCount - 1 - rank : rank,
    specificity,
    declaration.order,
  ];
}

/** @param {number[]} a @param {number[]} b */
function compareKeys(a, b) {
  for (const [i, value] of a.entries()) {
    if (value !== b[i]) return value - b[i];
  }
  return 0;
}

/**
 * The declarations that apply to each element, in cascade order, from the
 * lowest precedence to the highest.
 *
 * @param {CascadedDeclaration[]} declarations
 * @param {number} layerCount
 * @return {Map<string, CascadedDeclaration[]>}
 */
function cascadeOf(declarations, layerCount) {
  return new Map(
    elements.map((element) => {
      const applied = declarations
        .flatMap((declaration) => {
          const matching = declaration.selectors.filter((selector) =>
            selector.matches(element)
          );
          if (matching.length === 0) return [];
          const specificity = Math.max(
            ...matching.map((selector) => selector.specificity)
          );
          return [
            {
              declaration,
              key: cascadeKey(declaration, specificity, layerCount),
            },
          ];
        })
        .toSorted((a, b) => compareKeys(a.key, b.key))
        .map(({ declaration }) => declaration);
      return [element.name, applied];
    })
  );
}

/**
 * The declarations that apply to each element of the generated element set,
 * in cascade order, from the lowest precedence to the highest.
 *
 * @param {string} css
 * @param {Environment} [environment]
 * @return {Map<string, CascadedDeclaration[]>}
 */
export function cascadedDeclarations(css, environment = {}) {
  const { declarations, layerCount } = collectCascade(css, environment);
  return cascadeOf(declarations, layerCount);
}

/**
 * The value of every longhand and custom property each element of the
 * generated element set ends up with. A logical property maps through the
 * element's own `direction`, which it inherits from `environment` unless a
 * valid declaration sets it.
 *
 * @param {string} css
 * @param {Environment} [environment]
 * @return {Map<string, Record<string, string>>}
 */
export function computedStyles(css, environment = {}) {
  return new Map(
    [...cascadedDeclarations(css, environment)].map(([name, applied]) => [
      name,
      styleOf(applied, environment),
    ])
  );
}

/**
 * What a merge must keep on the same side of each unknown at-rule: the
 * unknown at-rules themselves, in order, and the styles of the declarations
 * between them, each segment taken alone. Returns undefined when the two
 * stylesheets agree, else the first difference.
 *
 * @param {string} before
 * @param {string} after
 * @param {Environment} [environment]
 * @return {string | undefined}
 */
export function opaqueDifference(before, after, environment = {}) {
  const left = collectCascade(before, environment);
  const right = collectCascade(after, environment);
  if (left.boundaries.join('\n') !== right.boundaries.join('\n')) {
    return `unknown at-rules differ: ${left.boundaries.join(' | ')} -> ${right.boundaries.join(' | ')}`;
  }
  for (let segment = 0; segment <= left.boundaries.length; segment++) {
    const expected = cascadeOf(
      left.declarations.filter((item) => item.segment === segment),
      left.layerCount
    );
    const actual = cascadeOf(
      right.declarations.filter((item) => item.segment === segment),
      right.layerCount
    );
    for (const element of elements) {
      const style = styleOf(expected.get(element.name) ?? [], environment);
      const other = styleOf(actual.get(element.name) ?? [], environment);
      for (const slot of new Set([
        ...Object.keys(style),
        ...Object.keys(other),
      ])) {
        if (style[slot] !== other[slot]) {
          return `segment ${segment} ${element.name} ${slot}: ${style[slot]} -> ${other[slot]}`;
        }
      }
    }
  }
  return undefined;
}
