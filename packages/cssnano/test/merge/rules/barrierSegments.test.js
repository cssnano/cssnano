import assert from 'node:assert/strict';
import { test } from 'node:test';
import postcss from 'postcss';
import preset from '../../../src/presets/default.js';

// `chrome 130` supports @scope, so a rule could cross it in the cascade.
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

// A declaration outside every rule writes without a selector, so a rule that
// moved past it could change which value wins.
test('should not move a rule across a @scope block whose own declaration may win', async () => {
  const css =
    ':where(.d){color:red}@scope (.a){color:blue}:where(.b){color:red}';
  assert.equal(await minify(css), css);
});

test('should not move a rule across a @scope block whose declaration lies in an @media block', async () => {
  const css =
    ':where(.d){color:red}@scope (.a){@media print{color:blue}}:where(.b){color:red}';
  assert.equal(await minify(css), css);
});

test('should not move a rule across an @media block that holds a @scope block with a declaration', async () => {
  const css =
    ':where(.d){color:red}@media print{@scope (.a){color:blue}}:where(.b){color:red}';
  assert.equal(await minify(css), css);
});

test('should join the rules of two @scope blocks that hold rules only', async () => {
  assert.equal(
    await minify('@scope (.a){.c{top:0}}@scope (.a){.d{top:0}}'),
    '@scope (.a){.c,.d{top:0}}'
  );
});

// The later of two definitions of one name wins, and an unknown at-rule may be one.
test('should not join the rules of two unknown at-rules with equal preludes', async () => {
  const css = '@unknown a{.c{top:0}}@unknown a{.d{top:0}}';
  assert.equal(await minify(css), css);
});

// The `.b` of layer x under @media print comes between the two, so moving the
// last `.b` up would let it lose to that write in print.
test('should not join the rules of two @layer x blocks across a write of layer x inside @media', async () => {
  const css =
    '@layer x{.a{top:0}}@media print{@layer x{.b{top:1}}}@layer x{.b{top:0}}';
  assert.equal(await minify(css), css);
});
