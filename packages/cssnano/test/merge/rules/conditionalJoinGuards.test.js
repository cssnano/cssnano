import assert from 'node:assert/strict';
import { test } from 'node:test';
import postcss from 'postcss';
import preset from '../../../src/presets/default.js';

const browserslist = { query: 'chrome 130' };

/**
 * @param {string} css
 * @return {Promise<string>}
 */
async function minify(css) {
  const result = await postcss(preset({ browserslist })).process(css, {
    from: undefined,
  });
  return result.css;
}

test('should not join equal rules in @media blocks of different conditions across a rule', async () => {
  const css =
    '@media print{.a{color:red}}.b{top:0}@media screen{.a{color:red}}';
  assert.equal(await minify(css), css);
});

// The later block's rule would win over the blue rule only if it moved past
// it, so the blocks may not join across a rule that sets the same property.
test('should not move an @media block past a rule that sets the same property with a conflicting value', async () => {
  const css =
    '@media print{.x{color:red}}.b{color:blue}@media print{.y{color:red}}';
  assert.equal(await minify(css), css);
});
