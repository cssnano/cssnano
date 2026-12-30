import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import postcss from 'postcss';
import advancedPreset from '#presets/advanced';
import defaultPreset from '#presets/default';
import litePreset from '#presets/lite';
import cssnano from '../src/index.js';
import { testTargets } from '../../../util/testHelpers.js';

const fixture = `h1{content:"©";color:#ff0000;z-index:10;display:grid}`;

/**
 * @param {import('postcss').AcceptedPlugin[] | Parameters<typeof cssnano>[0]} plugins
 *   a built preset, or cssnano options
 * @param {string} css
 */
async function minify(plugins, css = fixture) {
  const processor = Array.isArray(plugins)
    ? postcss(plugins)
    : postcss([cssnano(plugins)]);
  const result = await processor.process(css, { from: undefined });
  return result.css;
}

test('the default preset merges rules whose selectors differ only in pseudo-class name case', async () => {
  assert.strictEqual(
    await minify(
      defaultPreset({ browserslist: { query: testTargets } }),
      'a:HOVER{color:red}a:hover{top:0}'
    ),
    'a:hover{color:red;top:0}'
  );
});

describe('preset resolution', () => {
  test('uses the default preset when no preset is given', async () => {
    assert.strictEqual(
      await minify({}),
      await minify(defaultPreset({ browserslist: { query: testTargets } }))
    );
  });

  test('the imported lite preset given as preset runs the same plugins as the lite preset itself', async () => {
    assert.strictEqual(
      await minify({ preset: litePreset }),
      await minify(litePreset({ browserslist: { query: testTargets } }))
    );
  });

  test('the imported default preset given as preset runs the same plugins as the default preset itself', async () => {
    assert.strictEqual(
      await minify({ preset: defaultPreset }),
      await minify(defaultPreset({ browserslist: { query: testTargets } }))
    );
  });

  test('the imported advanced preset given as preset, with options, runs the same plugins as the preset with those options', async () => {
    const options = { disable: ['zindex'] };
    assert.strictEqual(
      await minify({ preset: advancedPreset, ...options }),
      await minify(advancedPreset(options))
    );
  });
});

describe('preset errors', () => {
  test('throws for a plugin list given as preset, since a preset is the function itself', () => {
    assert.throws(
      () =>
        cssnano({
          browserslist: { query: testTargets },
          preset: litePreset({ browserslist: { query: testTargets } }),
        }),
      {
        message: /^Option "preset" must be a preset imported from cssnano/v,
      }
    );
  });

  test('throws for a preset array, and says where its plugin settings go', () => {
    assert.throws(
      () =>
        cssnano({ browserslist: { query: testTargets }, preset: ['lite', {}] }),
      {
        message:
          'Option "preset" no longer takes an array; import the preset and move its plugin settings to disable and options.',
      }
    );
  });

  test('throws for a preset function in an array with its settings, and says where the settings go', () => {
    assert.throws(
      () =>
        cssnano({
          browserslist: { query: testTargets },
          preset: [litePreset, { discardComments: { removeAll: true } }],
        }),
      {
        message:
          'Option "preset" no longer takes an array; import the preset and move its plugin settings to disable and options.',
      }
    );
  });

  test('throws for a preset name, and shows the import that replaces it', () => {
    assert.throws(
      () => cssnano({ browserslist: { query: testTargets }, preset: 'lite' }),
      {
        message:
          'Option "preset" no longer takes a name; import lite from \'cssnano/presets/lite\' and set preset: lite.',
      }
    );
  });

  test('throws for a cssnano 9 package name, and shows the import that replaces it', () => {
    assert.throws(
      () =>
        cssnano({
          browserslist: { query: testTargets },
          preset: 'cssnano-preset-advanced',
        }),
      {
        message:
          'Option "preset" no longer takes a name; import advanced from \'cssnano/presets/advanced\' and set preset: advanced.',
      }
    );
  });

  test('throws for the default preset name, and says to delete it, because the default preset runs without it', () => {
    assert.throws(
      () =>
        cssnano({ browserslist: { query: testTargets }, preset: 'default' }),
      {
        message:
          'Option "preset" no longer takes a name; delete preset: \'default\', because cssnano runs the default preset without it.',
      }
    );
  });

  test('throws the generic preset message for a name that is not a cssnano preset', () => {
    assert.throws(
      () => cssnano({ browserslist: { query: testTargets }, preset: 'fast' }),
      {
        message:
          'Option "preset" must be a preset imported from cssnano, such as import lite from \'cssnano/presets/lite\'.',
      }
    );
  });

  test('throws for a misspelled option, instead of running the default preset', () => {
    assert.throws(
      () => cssnano({ browserslist: { query: testTargets }, presett: 'lite' }),
      {
        message: '"presett" is not an option of cssnano options.',
      }
    );
  });

  test('a built preset called with null throws a cssnano message, as cssnano(null) does', () => {
    assert.throws(() => litePreset(/** @type {never} */ (null)), {
      name: 'TypeError',
      message: 'The preset options must be an object.',
    });
  });
});

describe('plugin selection', () => {
  test('disable leaves out the named plugin', async () => {
    assert.strictEqual(
      await minify(
        { preset: advancedPreset, disable: ['zindex'] },
        `h1{z-index:10}`
      ),
      `h1{z-index:10}`
    );
  });

  test('a plugin that the advanced preset adds runs when no option disables it', async () => {
    assert.strictEqual(
      await minify({ preset: advancedPreset }, `h1{z-index:10}`),
      `h1{z-index:1}`
    );
  });

  test('options configure a plugin, such as the start index of zindex', async () => {
    assert.strictEqual(
      await minify(
        { preset: advancedPreset, options: { zindex: { startIndex: 15 } } },
        `h1{z-index:10}`
      ),
      `h1{z-index:15}`
    );
  });

  test('a plugin option, such as the ignore list of reduceInitial, reaches the plugin', async () => {
    const result = await cssnano({
      browserslist: { query: testTargets },
      preset: defaultPreset,
      options: { reduceInitial: { ignore: ['pointer-events'] } },
    }).process('.selector { pointer-events: initial; }', {
      from: undefined,
    });
    assert.strictEqual(result.css, '.selector{pointer-events:initial}');
  });

  test('should distinguish at-rule whitespace handling between lite and default presets', async () => {
    const input = '@media   (min-width: 1px) { h1 { color: red } }';

    assert.strictEqual(
      await minify(
        defaultPreset({ browserslist: { query: testTargets } }),
        input
      ),
      '@media(min-width:1px){h1{color:red}}'
    );
    assert.strictEqual(
      await minify(litePreset({ browserslist: { query: testTargets } }), input),
      '@media (min-width: 1px){h1{color:red}}'
    );
  });
});

test('the default preset merges rules whose values differ only in unit case', async () => {
  assert.strictEqual(
    await minify(
      defaultPreset({ browserslist: { query: testTargets } }),
      'a{width:10px}b{width:10PX}'
    ),
    'a,b{width:10px}'
  );
});

test('the default preset joins @media blocks that differ only in unit case', async () => {
  assert.strictEqual(
    await minify(
      defaultPreset({ browserslist: { query: testTargets } }),
      '@media (min-width:100PX){a{color:red}}@media (min-width:100px){b{top:0}}'
    ),
    '@media(min-width:100px){a{color:red}b{top:0}}'
  );
});

test('the default preset keeps the empty @media that an @else belongs to', async () => {
  assert.strictEqual(
    await minify(
      defaultPreset({ browserslist: { query: testTargets } }),
      '@media print{}@else{a{color:red}}'
    ),
    '@media print{}@else{a{color:red}}'
  );
});
