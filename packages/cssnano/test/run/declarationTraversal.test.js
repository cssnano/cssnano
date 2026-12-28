import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import postcss from 'postcss';
import { tokenize } from '@csstools/css-tokenizer';
import { hostPlugin } from '../../src/run/host.js';
import { hostPlan } from '../../src/run/hostPlan.js';

/** The tokens of `text`, as the tokenizer reads them. */
const tokenized = (text) => tokenize({ css: text }).slice(0, -1);

/**
 * Replaces the whole value with `text`.
 * @param {import('../../src/values/valueBuffer.js').ValueBuffer} buffer
 * @param {string} text
 */
function setText(buffer, text) {
  buffer.replaceAll(tokenized(text));
}

/**
 * Appends `text` to the value, as an insertion at its end.
 * @param {import('../../src/values/valueBuffer.js').ValueBuffer} buffer
 * @param {string} text
 */
function appendText(buffer, text) {
  const end = buffer.tokens().length;
  buffer.replaceRanges([{ start: end, end, tokens: tokenized(text) }]);
}

/**
 * A stage that gives each property the reducer that `select` returns for it.
 *
 * @param {(property: string) => ((buffer: import('../../src/values/valueBuffer.js').ValueBuffer) => void) | null} select
 * @returns {import('../../src/run/host.js').Stage}
 */
function valueStage(select) {
  return { forProperty: select };
}

/**
 * A host plugin that runs the stages in order, with no options.
 *
 * @param {import('../../src/run/host.js').Stage[]} stages
 */
function hostOf(stages) {
  return hostPlugin(
    hostPlan({
      members: stages.map((stage) => ({
        entry: { create: () => stage },
        options: {},
        targets: false,
      })),
    })
  );
}

/**
 * A reducer that appends `suffix` to the value, and counts its calls.
 *
 * @param {string} suffix
 * @param {string[]} [seen] the text each call received
 */
function appending(suffix, seen = []) {
  return (
    /** @type {import('../../src/values/valueBuffer.js').ValueBuffer} */ buffer
  ) => {
    seen.push(buffer.text());
    appendText(buffer, suffix);
  };
}

/**
 * @param {string} css
 * @param {import('postcss').AcceptedPlugin} plugin
 * @returns {Promise<string>}
 */
async function run(css, plugin) {
  const result = await postcss([plugin]).process(css, { from: undefined });
  return result.css;
}

describe('a value reducer in a host plugin', () => {
  test('changes the values of the properties its stage selects', async () => {
    const css = await run(
      'a{color:red;width:1px}',
      hostOf([
        valueStage((property) =>
          property === 'color' ? appending('!') : null
        ),
      ])
    );
    assert.equal(css, 'a{color:red!;width:1px}');
  });

  test('folds a value that several declarations of one property share only once', async () => {
    let calls = 0;
    await run(
      'a{color:red}b{color:red}c{color:red}',
      hostOf([
        valueStage(() => (buffer) => {
          calls++;
          appendText(buffer, '!');
        }),
      ])
    );
    assert.equal(calls, 1);
  });

  test('folds a declaration with no reducer for its property not at all', async () => {
    const seen = [];
    await run(
      'a{width:1px}',
      hostOf([
        valueStage((property) =>
          property === 'color' ? appending('!', seen) : null
        ),
      ])
    );
    assert.deepEqual(seen, []);
  });

  test('folds a value of another property again, since each property has its own memo', async () => {
    const seen = [];
    // One reducer object for both properties, as forProperty returns for properties treated alike.
    const reducer = appending('!', seen);
    await run(
      'a{color:red;background:red;color:red}',
      hostOf([valueStage(() => reducer)])
    );
    assert.deepEqual(seen, ['red', 'red']);
  });

  test('folds the same value separately for properties whose reducers run in another order', async () => {
    const css = await run(
      'a{color:x;background:x}',
      hostOf([
        valueStage((property) =>
          property === 'color' ? appending('A') : appending('B')
        ),
        valueStage((property) =>
          property === 'color' ? appending('B') : appending('A')
        ),
      ])
    );
    assert.equal(css, 'a{color:x A B;background:x B A}');
  });

  test('folds each declaration from its own source, not from a value an earlier one produced', async () => {
    const seen = [];
    const css = await run(
      'a{color:a;color:b}',
      hostOf([
        valueStage(() => (buffer) => {
          seen.push(buffer.text());
          if (buffer.text() === 'a') setText(buffer, 'b');
        }),
      ])
    );
    assert.equal(css, 'a{color:b;color:b}');
    assert.deepEqual(seen, ['a', 'b']);
  });

  test('leaves the raws of a declaration whose value does not change as they were', async () => {
    const root = postcss.parse('a{color:red /* c */}');
    const decl = /** @type {import('postcss').Declaration} */ (
      root.first.first
    );
    decl.raws.value = { raw: 'red /* c */', value: 'red' };
    decl.value = 'red';
    await postcss([
      hostOf([
        valueStage(
          () => (buffer) =>
            buffer.replaceRanges([{ start: 0, end: 0, tokens: [] }])
        ),
      ]),
    ]).process(root, { from: undefined });
    assert.deepEqual(decl.raws.value, { raw: 'red /* c */', value: 'red' });
  });

  test('replaces the value of a declaration that changes and drops its stale raw', async () => {
    const root = postcss.parse('a{color:red}');
    const decl = /** @type {import('postcss').Declaration} */ (
      root.first.first
    );
    decl.raws.value = { raw: 'red /* c */', value: 'red' };
    await postcss([hostOf([valueStage(() => appending('!'))])]).process(root, {
      from: undefined,
    });
    assert.equal(decl.value, 'red /* c */!');
    assert.equal(decl.raws.value, undefined);
  });

  test('reads the value of a declaration when its raw is stale', async () => {
    const root = postcss.parse('a{color:red}');
    const decl = /** @type {import('postcss').Declaration} */ (
      root.first.first
    );
    decl.value = 'blue';
    decl.raws.value = { raw: 'red', value: 'red' };
    const seen = [];
    await postcss([hostOf([valueStage(() => appending('', seen))])]).process(
      root,
      { from: undefined }
    );
    assert.deepEqual(seen, ['blue']);
  });

  test('reads the raw of a declaration when it matches the value, so comments in the source reach the reducer', async () => {
    const root = postcss.parse('a{color:red}');
    const decl = /** @type {import('postcss').Declaration} */ (
      root.first.first
    );
    decl.value = 'red';
    decl.raws.value = { raw: 'red /* c */', value: 'red' };
    const seen = [];
    await postcss([hostOf([valueStage(() => appending('', seen))])]).process(
      root,
      { from: undefined }
    );
    assert.deepEqual(seen, ['red /* c */']);
  });

  test('folds each declaration again in a later stylesheet, so no value survives its run', async () => {
    const seen = [];
    const processor = postcss([
      hostOf([valueStage(() => appending('', seen))]),
    ]);
    await processor.process('a{color:red}', { from: undefined });
    await processor.process('a{color:red}', { from: undefined });
    assert.deepEqual(seen, ['red', 'red']);
  });
});

describe('the stages of a host plugin in one run', () => {
  test('runs adjacent value stages on each declaration in pipeline order', async () => {
    const log = [];
    await run(
      'a{color:red;color:blue}',
      hostOf([
        valueStage(() => (buffer) => {
          log.push(`first ${buffer.text()}`);
          buffer.replaceRanges([{ start: 0, end: 0, tokens: [] }]);
        }),
        valueStage(() => (buffer) => {
          log.push(`second ${buffer.text()}`);
          buffer.replaceRanges([{ start: 0, end: 0, tokens: [] }]);
        }),
      ])
    );
    assert.deepEqual(log, [
      'first red',
      'second red',
      'first blue',
      'second blue',
    ]);
  });
});
