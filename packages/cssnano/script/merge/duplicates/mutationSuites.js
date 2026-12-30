import postcss from 'postcss';
import { onlyTransform } from '../../../test/merge/onlyTransform.js';
import { discardDuplicates as referenceDedupe } from './referenceDedupe.js';
import { generateDuplicateCases, serializeNode } from './generate.js';
import {
  attachStraySemicolons,
  dropSemicolonBefore,
} from '../../../src/ir/tree/straySemicolons.js';
import {
  IGNORED,
  ImportPlacement,
  UNCERTAIN,
} from '../../../src/ir/tree/importPlacement.js';
import cssnanoUtils from '#utils';

/** @import {AtRule, ChildNode, Container, Root} from 'postcss' */

/**
 * The merge transforms `names` run over a stylesheet, as the preset runs them,
 * with no browser targets, so the hook of the mutant and the reference agree.
 *
 * @param {('discardDuplicates' | 'mergeRules')[]} names
 * @return {(root: Root) => void}
 */
function hookOf(names) {
  const creator = onlyTransform(names);
  return (root) => {
    postcss([creator({ browserslist: { query: [] } })])
      .process(root, {
        from: undefined,
      })
      .sync();
  };
}
const dedupeHook = hookOf(['discardDuplicates']);
const mergeHook = hookOf(['mergeRules']);
const dedupeThenMergeHook = hookOf(['discardDuplicates', 'mergeRules']);

/**
 * @param {string} input
 * @return {Root}
 */
function parse(input) {
  return postcss.parse(input, { from: undefined });
}

/**
 * @param {Container} container
 * @return {void}
 */
function attachSemicolonsBelow(container) {
  attachStraySemicolons(container);
  for (const node of container.nodes ?? []) {
    if (node.type === 'atrule') attachSemicolonsBelow(node);
    else if (node.type === 'rule') node.walkAtRules(dropSemicolonBefore);
  }
}

/**
 * An input for the frozen dedupe, with each stray semicolon where the hook
 * puts it before it compares anything.
 *
 * @param {string} input
 * @return {Root}
 */
function parseForReference(input) {
  const root = parse(input);
  attachSemicolonsBelow(root);
  return root;
}

/**
 * Removes the top-level `@import` and `@namespace` rules that browsers ignore,
 * as the run does before any transform.
 *
 * @param {Root} root
 * @return {boolean} whether the placement of one is uncertain, so that the run
 *   keeps every rule
 */
function removeIgnored(root) {
  const placement = new ImportPlacement();
  let uncertain = false;
  /** @type {ChildNode[]} */
  const ignored = [];
  for (const node of root.nodes) {
    let head = '';
    if (node.type === 'rule') head = node.selector;
    else if (node.type === 'atrule') head = node.params;
    const block = 'nodes' in node && node.nodes !== undefined;
    const verdict = placement.read(node, cssnanoUtils.tokens(head), block);
    if (verdict === IGNORED) ignored.push(node);
    uncertain ||= verdict === UNCERTAIN;
  }
  for (const node of ignored) node.remove();
  return uncertain;
}

/**
 * The tree the frozen dedupe leaves. PostCSS gives the separator of a removed
 * first node to the node after it, but a stray semicolon belongs to the at-rule
 * it stands before, so the first at-rule keeps or lacks one as in the input.
 *
 * @param {string} input
 * @return {Root}
 */
function dedupedByReference(input) {
  const root = parseForReference(input);
  if (removeIgnored(root)) return root;
  const dropped = new Set(
    root.nodes.filter(({ raws }) => raws.before?.includes(';'))
  );
  const head = root.first;
  referenceDedupe(root);
  const { first } = root;
  if (first && first !== head) {
    const whitespace = (first.raws.before ?? '').replaceAll(';', '');
    first.raws.before = dropped.has(first) ? `;${whitespace}` : whitespace;
  }
  return root;
}

/**
 * The output of the frozen dedupe, the oracle for the hook.
 *
 * @param {string} input
 * @return {string}
 */
export function referenceDedupeOutput(input) {
  const root = dedupedByReference(input);
  return root.toString();
}

/**
 * The output of the frozen dedupe followed by the merge hook.
 *
 * @param {string} input
 * @return {string}
 */
export function referenceDedupeThenMergeOutput(input) {
  const root = dedupedByReference(input);
  mergeHook(root);
  return root.toString();
}

/**
 * Whether a block at-rule holds a layer, at any depth, or is one.
 *
 * @param {AtRule} atrule
 * @return {boolean}
 */
function holdsLayer(atrule) {
  if (atrule.name.toLowerCase() === 'layer') return true;
  let found = false;
  atrule.walkAtRules('layer', () => {
    found = true;
    return false;
  });
  return found;
}

/**
 * The first sibling pair of block at-rules, other than `@import`, that
 * serialize equally in a stylesheet and hold no layer. Dedupe keeps one of
 * each such pair.
 *
 * @param {string} output
 * @return {string | undefined} a description of the pair, or undefined when none exists
 */
export function duplicateSiblingViolation(output) {
  const root = parseForReference(output);
  /** @type {Container[]} */
  const containers = [root];
  root.walk((node) => {
    if (node.type === 'rule' || node.type === 'atrule') {
      containers.push(/** @type {Container} */ (node));
    }
  });
  for (const container of containers) {
    /** @type {Map<string, AtRule>} */
    const seen = new Map();
    for (const node of container.nodes ?? []) {
      if (node.type !== 'atrule' || !node.nodes) continue;
      if (node.name === 'import' || holdsLayer(node)) continue;
      // Browsers may drop an at-rule after a stray semicolon.
      const semicolon = node.raws.before?.includes(';') ? ';' : '';
      const key = semicolon + serializeNode(node);
      if (seen.has(key))
        return `@${node.name} ${node.params} repeats a sibling`;
      seen.set(key, node);
    }
  }
  return undefined;
}

/**
 * The mutation suites for `util/mutation-testing/mutation-runner.js --check
 * oracle`. Each check reads the input and the output only. `run` calls the
 * hook, so a mutant of `discardDuplicates.js` reaches the run.
 */
export const suites = [
  {
    name: 'dedupe',
    /**
     * @param {number} seed
     * @param {number} count
     * @return {string[]}
     */
    generate: (seed, count) => generateDuplicateCases(seed, count),
    /**
     * @param {string} input
     * @return {string}
     */
    run: (input) => {
      const root = parse(input);
      dedupeHook(root);
      return root.toString();
    },
    /**
     * @param {string} input
     * @param {string} output
     * @return {string | undefined}
     */
    check: (input, output) => {
      const expected = referenceDedupeOutput(input);
      return output === expected
        ? undefined
        : `dedupe output differs from the reference: ${expected}`;
    },
  },
  {
    name: 'dedupeThenMerge',
    /**
     * @param {number} seed
     * @param {number} count
     * @return {string[]}
     */
    generate: (seed, count) => generateDuplicateCases(seed, count),
    /**
     * @param {string} input
     * @return {string}
     */
    run: (input) => {
      const root = parse(input);
      dedupeThenMergeHook(root);
      return root.toString();
    },
    /**
     * @param {string} input
     * @param {string} output
     * @return {string | undefined}
     */
    check: (input, output) => {
      const expected = referenceDedupeThenMergeOutput(input);
      return output === expected
        ? undefined
        : `dedupe then merge differs from the reference: ${expected}`;
    },
  },
  {
    name: 'properties',
    /**
     * @param {number} seed
     * @param {number} count
     * @return {string[]}
     */
    generate: (seed, count) => generateDuplicateCases(seed, count),
    /**
     * @param {string} input
     * @return {string}
     */
    run: (input) => {
      const root = parse(input);
      dedupeHook(root);
      return root.toString();
    },
    /**
     * @param {string} _input
     * @param {string} output
     * @return {string | undefined}
     */
    check: (input, output) =>
      removeIgnored(parseForReference(input))
        ? undefined
        : duplicateSiblingViolation(output),
    /**
     * @param {string} input
     * @param {string} output
     * @param {(css: string) => string | null} run
     * @return {string | undefined}
     */
    checkRun: (input, output, run) =>
      run(output) === output ? undefined : 'dedupe is not idempotent',
  },
];
