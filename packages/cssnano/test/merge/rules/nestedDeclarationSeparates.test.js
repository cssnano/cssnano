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

// A declaration of the enclosing rule sits between the nested rules in source
// order, and CSS Nesting keeps it there, so the rules may not join across it.
test('should keep two equal nested rules apart across a declaration of their enclosing rule', async () => {
  assert.equal(
    await minify('.p{.a{color:red}top:0;.a{color:red}}'),
    '.p{top:0;.a{color:red}}'
  );
});

test('should keep two equal nested rules apart across a declaration in a block of their enclosing rule', async () => {
  assert.equal(
    await minify('.p{.a{color:red}@media print{top:0}.a{color:red}}'),
    '.p{@media print{top:0}.a{color:red}}'
  );
});

test('should move the first of two equal nested rules down past a nested rule, but not past a declaration of the enclosing rule', async () => {
  assert.equal(
    await minify('.p{.a{color:red}.b{color:blue}top:0;.a{color:red}}'),
    '.p{.b{color:blue}top:0;.a{color:red}}'
  );
});
