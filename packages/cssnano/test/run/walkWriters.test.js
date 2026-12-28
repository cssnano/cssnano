import { suite, test } from 'node:test';
import assert from 'node:assert/strict';

// The counter must hook the tokenizer before the walk loads it.
const { counter } = await import('../../../../util/countTokenize.js');
const { createRunContext } = await import('../../src/run/runContext.js');
const { default: postcss } = await import('postcss');
const { buildRecords } = await import('../../src/ir/tree/buildRecords.js');
const { walkDown } = await import('../../src/run/walkDown.js');
const { declarationPlansOf } = await import('../../src/run/declarationWalk.js');
const { commentStateOf } =
  await import('../../src/run/comments/commentState.js');
const { AT_RULE_BLOCK, DECLARATION, RULE } =
  await import('../../src/ir/blockRecord.js');
const { onlyTransform, MERGE_TRANSFORMS } =
  await import('../merge/onlyTransform.js');
const { hostPlan } = await import('../../src/run/hostPlan.js');
const { ident, integer } =
  await import('../../src/values/tokenConstructors.js');
const { tokens } = await import('../../src/utils/value.js');
const { tokenizeMode } = await import('../../src/values/tokenizeMode.js');
const { ValueBuffer } = await import('../../src/values/valueBuffer.js');
const { tokensText } = await import('../../src/values/tokensText.js');
const { default: minifyParams } =
  await import('../../src/plugins/postcss-minify-params/index.js');
const { default: normalizeString } =
  await import('../../src/plugins/postcss-normalize-string/index.js');
const { default: normalizeUrl } =
  await import('../../src/plugins/postcss-normalize-url/index.js');
const { walkUp } = await import('../../src/run/walkUp.js');
const { runDriver } = await import('../../src/run/runDriver.js');
const { discardUnusedSymbols } =
  await import('../../src/plugins/postcss-discard-unused/index.js');
const { foldShorthandDeclaration } =
  await import('../../src/merge/longhand/minifyShorthand.js');
const { readBlock } =
  await import('../merge/longhand/helpers/declarationItems.js');
const { reduceBlock, itemTokensSpellText } =
  await import('../merge/longhand/helpers/declarationItems.js');
const { longstandingFeatures } =
  await import('../../src/run/syntaxFeatures.js');
const { discardOverriddenInList } =
  await import('../../src/merge/longhand/decl/overriddenDeclarations.js');
const { replaceFirst } = await import('./replaceFirst.js');

const helpers = { result: { warn() {}, messages: [] } };

/**
 * The records of a stylesheet after the build and the record walk with
 * `stages`, as the host runs them.
 *
 * @param {import('postcss').Root} root
 * @param {import('../../src/run/host.js').Stage[]} stages
 * @returns {{records: import('../../src/ir/blockRecords.js').BlockRecords, context: import('../../src/run/runContext.js').RunContext}}
 */
function recordsAfterWalk(root, stages) {
  const context = createRunContext(undefined);
  const { records } = buildRecords(root, context);
  walkDown(
    records,
    context,
    declarationPlansOf(stages, false, commentStateOf(stages))
  );
  return { records, context };
}

suite(
  'the record walk writes the prelude of an at-rule that a stage edits',
  () => {
    test('a prelude that no stage edits is not written, and its tokens spell its text without tokenizing', () => {
      const root = postcss.parse('@media screen and (x) {}');
      const stage = {
        forAtRule: () => ({ buffer: (buffer) => buffer.tokens() }),
      };
      const { records, context } = recordsAfterWalk(root, [stage]);
      const atRule = records.links.firstChild(records.root.index);
      assert.equal(records.entry(atRule).marked, false);
      const before = counter.totalCalls();
      const list = context.tokenLists.get(records.entry(atRule).preludeId);
      assert.equal(list.length, 7);
      assert.equal(counter.totalCalls() - before, 0);
    });

    test('a prelude that a stage edits is written as tokens that spell its text', () => {
      const root = postcss.parse('@media screen and (x) {}');
      const stage = {
        forAtRule: () => ({
          buffer: (buffer) => replaceFirst(buffer, ident('z')),
        }),
      };
      const { records, context } = recordsAfterWalk(root, [stage]);
      const atRule = records.links.firstChild(records.root.index);
      assert.equal(records.entry(atRule).marked, true);
      const before = counter.totalCalls();
      const list = context.tokenLists.get(records.entry(atRule).preludeId);
      assert.equal(counter.totalCalls() - before, 0);
      assert.equal(list.map((token) => token[1]).join(''), 'z and (x)');
    });
  }
);

/**
 * The declaration records of a stylesheet after the build and the record walk
 * with `stages`, as the host runs them, in document order.
 *
 * @param {import('postcss').Root} root
 * @param {import('../../src/run/host.js').Stage[]} stages
 * @returns {{declarations: import('../../src/ir/declarationRecord.js').DeclarationRecord[], context: import('../../src/run/runContext.js').RunContext}}
 */
function declarationsAfterWalk(root, stages) {
  const context = createRunContext(undefined);
  const { records } = buildRecords(root, context);
  walkDown(
    records,
    context,
    declarationPlansOf(stages, false, commentStateOf(stages))
  );
  /** @type {import('../../src/ir/declarationRecord.js').DeclarationRecord[]} */
  const declarations = [];
  /** @param {number} container */
  const visit = (container) => {
    for (
      let entry = records.links.firstChild(container);
      entry !== -1;
      entry = records.links.nextSibling(entry)
    ) {
      const record = records.entry(entry);
      if (record.kind === DECLARATION) declarations.push(record);
      else if (record.kind === RULE || record.kind === AT_RULE_BLOCK) {
        visit(entry);
      }
    }
  };
  visit(records.root.index);
  return { declarations, context };
}

suite('the record walk reads the value lists the build interned', () => {
  test("a reader takes the value list the walk's stages left, without tokenizing", () => {
    const root = postcss.parse('a { margin: 0 1px }');
    const stage = {
      forProperty: () => (buffer) => replaceFirst(buffer, integer(1)),
    };
    const { declarations, context } = declarationsAfterWalk(root, [stage]);
    const [decl] = declarations;
    assert.equal(tokensText(context.tokenLists.get(decl.valueList)), '1 1px');
    const before = counter.totalCalls();
    assert.equal(context.tokenLists.get(decl.valueList).length, 3);
    assert.equal(counter.totalCalls() - before, 0);
  });

  test('two declarations of one property in one context that spell one value share one list', () => {
    const root = postcss.parse('a { margin: 0 1px } b { margin: 0 1px }');
    const stage = {
      forProperty: () => (buffer) => replaceFirst(buffer, integer(1)),
    };
    const [first, second] = declarationsAfterWalk(root, [stage]).declarations;
    assert.equal(first.valueList, second.valueList);
  });
});

suite('the record walk shares one token list per value text', () => {
  test('two properties that spell one value share one token list', () => {
    const root = postcss.parse('a { margin: 0 1px } b { padding: 0 1px }');
    const stage = {
      forProperty: () => (buffer) => replaceFirst(buffer, integer(1)),
    };
    const [first, second] = declarationsAfterWalk(root, [stage]).declarations;
    assert.equal(first.valueList, second.valueList);
  });

  test("a value's stages read the list another property's value left, without tokenizing", () => {
    const root = postcss.parse('a { margin: 0 1px } b { padding: 0 1px }');
    const context = createRunContext(undefined);
    const { records } = buildRecords(root, context);
    const stage = {
      forProperty: () => (buffer) => buffer.tokens(),
    };
    const before = counter.totalCalls();
    walkDown(
      records,
      context,
      declarationPlansOf([stage], false, commentStateOf([stage]))
    );
    assert.equal(counter.totalCalls() - before, 0);
  });

  test('a unicode-range value does not take a list read in the default mode', () => {
    const root = postcss.parse(
      'a { color: u+0-7f } b { unicode-range: u+0-7f }'
    );
    const seen = [];
    const stage = {
      forProperty: () => (buffer) => {
        seen.push(buffer.tokens().length);
      },
    };
    declarationsAfterWalk(root, [stage]);
    assert.equal(seen[1], 1);
  });

  test('a unicode-range value that loses a comment is read in its tokenizer mode', () => {
    const root = postcss.parse('a { unicode-range: U+0025/* drop */-00FF }');
    const seen = [];
    const stage = {
      comments: () => () => true,
      forProperty: () => (buffer) => {
        seen.push(buffer.tokens().length);
      },
    };
    declarationsAfterWalk(root, [stage]);
    assert.equal(
      seen[0],
      tokens('U+0025 -00FF', tokenizeMode('unicode-range')).length
    );
  });

  test('the record walk does not mark a declaration whose stage reads its tokens and edits nothing', () => {
    const root = postcss.parse('a { unicode-range: u+0-7f }');
    const stage = {
      forProperty: () => (buffer) => {
        buffer.tokens();
      },
    };
    const [declaration] = declarationsAfterWalk(root, [stage]).declarations;
    assert.equal(declaration.marked, false);
  });
});

suite('the record walk keeps text that a style query compares', () => {
  test('a value that calls a custom function is not edited by a stage', () => {
    const root = postcss.parse('a { width: --size(1px) }');
    const stage = {
      forProperty: () => (buffer) => replaceFirst(buffer, ident('z')),
    };
    const { declarations, context } = declarationsAfterWalk(root, [stage]);
    const [decl] = declarations;
    assert.equal(
      tokensText(context.tokenLists.get(decl.valueList)),
      '--size(1px)'
    );
  });

  test('a value that calls a custom function keeps its comment and whitespace', () => {
    const root = postcss.parse('a { width: --size(a,  b /* drop */ ,c) }');
    const stage = { comments: () => () => true };
    const { declarations, context } = declarationsAfterWalk(root, [stage]);
    const [decl] = declarations;
    assert.equal(
      tokensText(context.tokenLists.get(decl.valueList)),
      '--size(a,  b /* drop */ ,c)'
    );
  });
});

suite('the at-rule reducers write tokens that spell their text', () => {
  test("minify-params' edited tokens spell text()", () => {
    const { buffer: reduce } = minifyParams
      .create({}, ['defaults'])
      .forAtRule('media');
    const buffer = new ValueBuffer('screen  and (min-width: 1px), print');
    reduce(buffer, 0);
    assert.equal(tokensText(buffer.tokens()), buffer.text());
  });

  test("normalize-string's prelude reducer's edited tokens spell text()", () => {
    const { buffer: reduce } = normalizeString.create({}).forAtRule('import');
    const buffer = new ValueBuffer("'a' screen");
    reduce(buffer, 0);
    assert.equal(tokensText(buffer.tokens()), buffer.text());
  });

  test("normalize-url's @import reducer's edited tokens spell text()", () => {
    const { buffer: reduce } = normalizeUrl.create({}).forAtRule('import');
    const buffer = new ValueBuffer("url('a.css') screen");
    reduce(buffer, 0);
    assert.equal(tokensText(buffer.tokens()), buffer.text());
  });
});

/**
 * The walk up of `root`, as the host runs it.
 * @param {import('postcss').Root} root
 * @param {import('../../src/run/hostPlan.js').RunPlan} plan
 * @return {number} the tokenize calls of the walk and the end, which read the lists the build made
 */
function afterWalk(root, plan) {
  const context = createRunContext(undefined);
  const state = runDriver.build(root, context);
  const before = counter.totalCalls();
  walkUp(state, plan);
  runDriver.end(state, {
    browsers: [],
    folded: false,
    result: helpers.result,
  });
  return counter.totalCalls() - before;
}

suite('the after-merge walk reads the selector lists the build made', () => {
  test('uniqueSelectors reads the selector tokens the build made, without tokenizing', () => {
    const root = postcss.parse('b, a, b {}');
    const rule = root.first;
    assert.equal(afterWalk(root, hostPlan({ uniqueSelectors: {} })), 0);
    assert.equal(rule.selector, 'a,b');
  });

  test("discard-unused's namespace prefixes read the selector uniqueSelectors wrote, without tokenizing", () => {
    const root = postcss.parse('ns|a, b, ns|a {}');
    const rule = root.first;
    const plan = hostPlan({
      uniqueSelectors: {},
      symbols: [{ transform: discardUnusedSymbols, options: {} }],
    });
    assert.equal(afterWalk(root, plan), 0);
    assert.equal(rule.selector, 'b,ns|a');
  });
});

suite('the merge longhand readers read the text their writers wrote', () => {
  test('overriddenDeclarations reads the text minifyShorthand wrote, without tokenizing', () => {
    const root = postcss.parse('a { gap: 1px 1px; gap: 2px }');
    const block = readBlock(root.first, createRunContext());
    foldShorthandDeclaration(block.list, 0, 'gap');
    const before = counter.totalCalls();
    discardOverriddenInList(block.list, block.list.chain, longstandingFeatures);
    assert.equal(counter.totalCalls() - before, 0);
  });

  test("minifyShorthand's edited tokens spell text()", () => {
    const root = postcss.parse('a { gap: 1px 1px }');
    const reduced = reduceBlock(root.first, (list) =>
      foldShorthandDeclaration(list, 0, 'gap')
    );
    assert.ok(itemTokensSpellText(reduced));
  });

  test('foldShorthandDeclaration reads the text it wrote, without tokenizing', () => {
    const root = postcss.parse('a { gap: 1px 1px }');
    const block = readBlock(root.first, createRunContext());
    foldShorthandDeclaration(block.list, 0, 'gap');
    const before = counter.totalCalls();
    foldShorthandDeclaration(block.list, 0, 'gap');
    assert.equal(counter.totalCalls() - before, 0);
  });
});

suite('the merge longhand writers no traced reader reads', () => {
  test("borderReducer's singleton write drops raws.value", () => {
    const root = postcss.parse(
      'a{border-color:red /*x*/ red;border-top-style:solid!important}'
    );
    postcss([
      onlyTransform(MERGE_TRANSFORMS)({
        browserslist: { query: ['defaults'] },
      }),
    ])
      .process(root, { from: undefined })
      .sync();
    assert.equal(root.first.first.raws.value, undefined);
  });

  test("boxReducer's singleton write drops raws.value", () => {
    const root = postcss.parse('a{margin:1px /*x*/ 2px}');
    postcss([
      onlyTransform(MERGE_TRANSFORMS)({
        browserslist: { query: ['defaults'] },
      }),
    ])
      .process(root, { from: undefined })
      .sync();
    assert.equal(root.first.first.raws.value, undefined);
  });

  test("slotSolver's shorthand write drops raws.value", () => {
    const root = postcss.parse(
      'a{margin:1px 2px 1px 2px /*x*/;margin-left:5px}'
    );
    postcss([
      onlyTransform(MERGE_TRANSFORMS)({
        browserslist: { query: ['defaults'] },
      }),
    ])
      .process(root, { from: undefined })
      .sync();
    assert.equal(root.first.first.raws.value, undefined);
  });

  test("columns' singleton write drops raws.value", () => {
    const root = postcss.parse('a{columns:2 /*x*/ auto}');
    postcss([
      onlyTransform(MERGE_TRANSFORMS)({
        browserslist: { query: ['defaults'] },
      }),
    ])
      .process(root, { from: undefined })
      .sync();
    assert.equal(root.first.first.raws.value, undefined);
  });
});
