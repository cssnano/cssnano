import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { describe, test } from 'node:test';
import postcss from 'postcss';
import cssnano from '../../src/index.js';
import defaultPreset from '../../src/presets/default.js';
import { buildRecords } from '../../src/ir/tree/buildRecords.js';
import { AT_RULE_BLOCK, RULE } from '../../src/ir/blockRecord.js';
import { createRunContext } from '../../src/run/runContext.js';
import {
  IN_KEYFRAMES,
  IN_PROPERTY,
  KEYFRAME_RULE,
  PERCENTAGE_SYNTAX,
  hasContextBit,
  recordContextOf,
  withBit,
} from '../../src/run/context.js';
import { syntaxAllowsPercentage } from '../../src/utils/syntaxPercentage.js';
import cssnanoUtils from '#utils';

/** @import {BlockRecords} from '../../src/ir/blockRecords.js' */
/** @import {TokenLists} from '../../src/ir/tokenLists.js' */

const edgeCasesFile = new URL(
  '../../script/run/edgeCases.css',
  import.meta.url
);

/** The at-rule names whose blocks give their rules keyframe-selector semantics. */
const keyframeAtRuleNames = new Set([
  'keyframes',
  '-webkit-keyframes',
  '-moz-keyframes',
  '-o-keyframes',
]);

/**
 * Whether the syntax of an `@property` rule allows percentages, by the node
 * form: the last syntax declaration decides, and no declaration allows them.
 *
 * @param {postcss.AtRule} atRule
 * @returns {boolean}
 */
function nodePropertyAllowsPercentage(atRule) {
  const syntax = atRule.nodes?.findLast(
    (node) => node.type === 'decl' && node.prop.toLowerCase() === 'syntax'
  );
  return syntax?.type !== 'decl' || syntaxAllowsPercentage(syntax.value);
}

/**
 * The context of a container by the node form, which the record form must
 * equal. It is the reference the record walk is checked against.
 *
 * @param {postcss.Container | postcss.Document} node
 * @param {WeakMap<object, number>} contexts
 * @returns {number}
 */
function nodeContextOf(node, contexts) {
  const known = contexts.get(node);
  if (known !== undefined) return known;
  let context = 0;
  if (
    node.parent &&
    hasContextBit(nodeContextOf(node.parent, contexts), IN_KEYFRAMES)
  ) {
    context = IN_KEYFRAMES;
  }
  if (node.type === 'atrule') {
    const name = cssnanoUtils.asciiLowerCase(node.name);
    if (name.endsWith('keyframes')) context = withBit(context, IN_KEYFRAMES);
    if (name === 'property') {
      context = withBit(context, IN_PROPERTY);
      if (nodePropertyAllowsPercentage(node)) {
        context = withBit(context, PERCENTAGE_SYNTAX);
      }
    }
  }
  if (
    node.parent?.type === 'atrule' &&
    keyframeAtRuleNames.has(cssnanoUtils.asciiLowerCase(node.parent.name))
  ) {
    context = withBit(context, KEYFRAME_RULE);
  }
  contexts.set(node, context);
  return context;
}

/**
 * The context of each container of a tree, in document order, by the node
 * form: the stylesheet, each rule, and each at-rule with a block.
 *
 * @param {postcss.Root} root
 * @returns {number[]}
 */
function nodeContextsOf(root) {
  const contexts = new WeakMap();
  /** @type {number[]} */
  const found = [];
  /** @param {postcss.Container} container */
  const visit = (container) => {
    found.push(nodeContextOf(container, contexts));
    for (const child of container.nodes ?? []) {
      if (child.type === 'rule' || (child.type === 'atrule' && child.nodes)) {
        visit(child);
      }
    }
  };
  visit(root);
  return found;
}

/**
 * The context of each container of the records of a build with no stage, in
 * document order, computed by the record form from the stylesheet down.
 *
 * @param {BlockRecords} records
 * @param {TokenLists} tokenLists
 * @returns {number[]}
 */
function recordContextsOf(records, tokenLists) {
  /** @type {number[]} */
  const found = [];
  /**
   * @param {import('../../src/ir/blockRecord.js').ArenaIndex} container
   * @param {number} context
   */
  const visit = (container, context) => {
    found.push(context);
    for (
      let child = records.links.firstChild(container);
      child !== -1;
      child = records.links.nextSibling(child)
    ) {
      const { kind } = records.entry(child);
      if (kind === RULE || kind === AT_RULE_BLOCK) {
        visit(child, recordContextOf(records, tokenLists, child, context));
      }
    }
  };
  visit(records.root.index, 0);
  return found;
}

/**
 * @param {string} css
 * @returns {{node: number[], record: number[]}}
 */
function contextsOf(css) {
  const root = postcss.parse(css);
  const context = createRunContext();
  const { records } = buildRecords(root, context);
  return {
    node: nodeContextsOf(root),
    record: recordContextsOf(records, context.tokenLists),
  };
}

describe('the record form of a container context', () => {
  test('every container of edgeCases.css has the context of the node form', () => {
    const { node, record } = contextsOf(readFileSync(edgeCasesFile, 'utf8'));
    assert.deepEqual(record, node);
  });

  test('every container of each framework stylesheet has the context of the node form', () => {
    const frameworksDir = new URL('../../../../frameworks/', import.meta.url);
    for (const file of readdirSync(frameworksDir).toSorted()) {
      const { node, record } = contextsOf(
        readFileSync(new URL(file, frameworksDir), 'utf8')
      );
      assert.deepEqual(record, node, file);
    }
  });

  test('rules inside keyframes of any vendor spelling have the context of the node form', () => {
    const { node, record } = contextsOf(
      '@-webkit-keyframes k{from{color:red}to{color:blue}}@KeyFrames j{50%{top:0}}'
    );
    assert.deepEqual(record, node);
  });

  test('an @property whose last syntax declaration keeps an important comment has the context of the node form', () => {
    const { node, record } = contextsOf(
      '@property --a{syntax:"<percentage>" /*! keep */;inherits:false}@property --b{syntax:"<length>" /*! keep */;inherits:false}'
    );
    assert.deepEqual(record, node);
  });
});

test('an @property whose syntax nests brackets too deep to parse keeps the unit of 0%', async () => {
  const syntax = `${'['.repeat(513)}<length>${']'.repeat(513)}`;
  const css = `@property --a{syntax:"${syntax}";inherits:false;initial-value:0%}`;
  const result = await cssnano({ preset: defaultPreset }).process(css, {
    from: undefined,
  });
  assert.equal(result.css, css);
});
