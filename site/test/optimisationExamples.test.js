import assert from 'node:assert/strict';
import { test } from 'node:test';
import postcss from 'postcss';
import cssnano from 'cssnano';
import advancedPreset from 'cssnano/presets/advanced';
import { presetEntriesKey } from '../../packages/cssnano/src/presets/presetEntries.js';
import optimisations from '../src/_data/optimisations.js';

/** The advanced preset runs every documented transform. */
const advancedOptions = advancedPreset[presetEntriesKey].map(
  ([, option]) => option
);

/**
 * Compacts the layout an example is written in without changing any value or
 * selector, so no transform's work is done on either side of a comparison.
 * The comment that marks a removed rule is dropped.
 * @type {import('postcss').Plugin}
 */
const compactLayout = {
  postcssPlugin: 'compact-layout',
  Once(root) {
    root.raws = {};
    root.walk((node) => {
      if (node.type === 'comment' && node.text === '(removed)') {
        node.remove();
        return;
      }
      node.raws = {};
      if (node.type === 'rule') {
        node.selector = node.selectors.join(',');
      }
    });
  },
};

/** @param {string} css */
async function compact(css) {
  return (await postcss([compactLayout]).process(css, { from: undefined })).css;
}

/**
 * Runs only one transform of the advanced preset.
 * @param {string} css
 * @param {string} option
 */
async function transformWith(css, option) {
  const disable = advancedOptions.filter((name) => name !== option);
  const result = await postcss([
    cssnano({ preset: advancedPreset, disable }),
  ]).process(css, { from: undefined });
  return result.css;
}

for (const optimisation of optimisations) {
  test(`${optimisation.shortName} example output is what its transform produces`, async () => {
    const option = /** @type {string} */ (optimisation.option);
    const transformed = await transformWith(optimisation.inputExample, option);
    // Compacting would do the whitespace transform's own work, so its example is compared as written.
    if (option === 'normalizeWhitespace') {
      assert.equal(transformed, optimisation.outputExample.trimEnd());
      return;
    }
    assert.equal(
      await compact(transformed),
      await compact(optimisation.outputExample)
    );
  });
}
