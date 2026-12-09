import assert from 'node:assert/strict';
import { test } from 'node:test';
import postcss from 'postcss';
import { processCSSFactory } from '../../../../../util/testHelpers.js';
import { onlyTransform } from '../onlyTransform.js';
const plugin = onlyTransform(['mergeRules']);

const { processCSS, passthroughCSS } = processCSSFactory(plugin);

test(
  'should merge identical media queries without reordering conflicting nth-child rules',
  processCSS(
    `@media screen and (min-width:1601px) {
  .container .card:not(.nomargin) {
    width: 15%;
    margin-right: 1%;
    margin-left: 1%
  }

  .container .card:not(.nomargin):nth-child(6n) {
    margin-right: 0
  }

  .container .card:not(.nomargin):nth-child(6n-5) {
    margin-left: 0
  }
}
@media screen and (min-width:1601px) {
  .container .card:not(.nomargin) {
    width: 18.4%;
    margin-right: 1%;
    margin-left: 1%
  }

  .container .card:not(.nomargin):nth-child(6n) {
    margin-right: 1%
  }

  .container .card:not(.nomargin):nth-child(6n-5) {
    margin-left: 1%
  }

  .container .card:not(.nomargin):nth-child(5n) {
    margin-right: 0
  }

  .container .card:not(.nomargin):nth-child(5n-4) {
    margin-left: 0
  }
}`,
    `@media screen and (min-width:1601px) {
  .container .card:not(.nomargin) {
    width: 15%;
    margin-right: 1%;
    margin-left: 1%
  }

  .container .card:not(.nomargin):nth-child(6n) {
    margin-right: 0
  }

  .container .card:not(.nomargin):nth-child(6n-5) {
    margin-left: 0
  }
  .container .card:not(.nomargin) {
    width: 18.4%;
    margin-right: 1%;
    margin-left: 1%
  }

  .container .card:not(.nomargin):nth-child(6n) {
    margin-right: 1%
  }

  .container .card:not(.nomargin):nth-child(6n-5) {
    margin-left: 1%
  }

  .container .card:not(.nomargin):nth-child(5n) {
    margin-right: 0
  }

  .container .card:not(.nomargin):nth-child(5n-4) {
    margin-left: 0
  }
}`
  )
);

// Blocks with equal conditions only join when nothing between them sets a
// conflicting property, because the later block would otherwise change the
// order in which equal-specificity rules cascade.

test(
  'should merge equal @media blocks that surround a rule with other properties (#806)',
  processCSS(
    '@media print{.a{color:red}}.b{width:1px}@media print{.c{height:1px}}',
    '@media print{.a{color:red}.c{height:1px}}.b{width:1px}'
  )
);

test(
  // `.b{top}` cannot move up past `.x{top}`, but `.a{color}` can move down past
  // `.x` into the later block, which keeps `.a` before `.b`.
  'should move an earlier equal @media block down when the rule between sets a property only the earlier block sets',
  processCSS(
    '@media (min-width:640px){.a{color:red}}.x{top:0}@media (min-width:640px){.b{top:2px}}',
    '.x{top:0}@media (min-width:640px){.a{color:red}.b{top:2px}}'
  )
);

test(
  // `.x` sets `color`, which the earlier block sets, and `top`, which the later
  // block sets, so neither block can move past it.
  'should not join equal @media blocks in either direction when the rule between sets a property from each block',
  passthroughCSS(
    '@media (min-width:640px){.a{color:red}}.x{color:blue;top:0}@media (min-width:640px){.b{top:2px}}'
  )
);

test(
  // The @layer inside the earlier block is not modelled, so the block stays put
  // even though nothing between the blocks sets a property the block sets.
  'should not move an equal @media block that holds an @layer down past a rule',
  passthroughCSS(
    '@media print{.a{color:red}@layer x{.y{top:0}}}.x{top:0}@media print{.b{top:2px}}'
  )
);

test(
  'should not merge equal @media blocks across a rule that sets the same property',
  passthroughCSS(
    '@media print{.a{color:red}}.b{color:blue}@media print{.c{color:green}}'
  )
);

test(
  // `margin:0` resets `margin-left`. An element with classes b and c gets
  // `margin-left:2px` only while the second block stays after the shorthand;
  // moving it up beside `.a` would let `margin:0` win.
  'should not merge equal @media blocks across a shorthand that resets their longhands',
  passthroughCSS(
    '@media (min-width:1px){.a{margin-left:1px}}.b{margin:0}@media (min-width:1px){.c{margin-left:2px}}'
  )
);

test(
  // Every rule between the two (min-width:640px) blocks sets `width`, so an
  // element with classes foo and bar needs the later block to stay last.
  'should not join equal @media blocks because one element can match both .foo and .bar, so the blocks keep their order (#111)',
  passthroughCSS(
    '.foo{width:10px}@media (min-width:640px){.foo{width:150px}}.bar{width:20px}@media (min-width:320px){.bar{width:200px}}@media (min-width:640px){.bar{width:300px}}'
  )
);

test(
  'should not merge @media blocks with different conditions',
  passthroughCSS(
    '@media print{.a{color:red}}.b{width:1px}@media screen{.c{height:1px}}'
  )
);

test(
  'should not merge named @layer blocks, because layer order follows the first appearance',
  passthroughCSS('@layer x{.a{color:red}}.b{width:1px}@layer x{.c{height:1px}}')
);

test(
  'should merge equal @supports blocks across a rule with other properties',
  processCSS(
    '@supports (display:grid){.a{color:red}}.b{width:1px}@supports (display:grid){.c{height:1px}}',
    '@supports (display:grid){.a{color:red}.c{height:1px}}.b{width:1px}'
  )
);

test(
  'should merge equal @container blocks across a rule with other properties',
  processCSS(
    '@container (min-width:1px){.a{color:red}}.b{width:1px}@container (min-width:1px){.c{height:1px}}',
    '@container (min-width:1px){.a{color:red}.c{height:1px}}.b{width:1px}'
  )
);

test(
  'should not merge equal @media blocks across an unanalysable at-rule',
  passthroughCSS(
    '@media print{.a{color:red}}@unknown x{.b{width:1px}}@media print{.c{height:1px}}'
  )
);

// An @layer inside the later block keeps the blocks from joining, because
// moving the layer earlier could reorder layers. The rule beside it still
// belongs to an equivalent block, so it moves up and merges as before.
test(
  'should merge a rule into an equal @media block when the later block holds an @layer',
  processCSS(
    '@media print{.a{color:red;width:1px}}@media print{.c{color:red;width:1px}@layer x{.b{top:0}}}',
    '@media print{.a,.c{color:red;width:1px}}@media print{@layer x{.b{top:0}}}'
  )
);

test(
  'should move a rule into an equal @media block when the later block holds an @layer and nothing merges',
  processCSS(
    '@media print{.a{color:red}}@media print{.c{width:1px}@layer x{.b{top:0}}}',
    '@media print{.a{color:red}.c{width:1px}}@media print{@layer x{.b{top:0}}}'
  )
);

// Down joins: the earlier block cannot move up past `.x`'s `top` conflict with
// the later block, but it can move down past `.x`, since `.x` shares no
// property with the earlier block.

test(
  'should move an earlier equal @supports block down when the rule between sets a property only the later block sets',
  processCSS(
    '@supports (display:grid){.a{color:red}}.x{top:0}@supports (display:grid){.b{top:2px}}',
    '.x{top:0}@supports (display:grid){.a{color:red}.b{top:2px}}'
  )
);

test(
  'should move an earlier equal @container block down when the rule between sets a property only the later block sets',
  processCSS(
    '@container (min-width:1px){.a{color:red}}.x{top:0}@container (min-width:1px){.b{top:2px}}',
    '.x{top:0}@container (min-width:1px){.a{color:red}.b{top:2px}}'
  )
);

test(
  // After the first down join the block stands at the second position, so the
  // third block must be compared against writes between that position and its own.
  'should join a chain of three equal @media blocks downward into the last position',
  processCSS(
    '@media print{.a{color:red}}.x{top:0}@media print{.b{top:1px}}.y{height:3px}@media print{.c{height:2px}}',
    '.x{top:0}.y{height:3px}@media print{.a{color:red}.b{top:1px}.c{height:2px}}'
  )
);

// As in picnic: each `display` block can move down to its `margin-left`
// counterpart only once the `display` block after it has moved past.

test(
  'should join each block of a run with its counterpart in a later run once the block after it has moved down',
  processCSS(
    '@media (min-width:1px){.c1{display:none}}@media (min-width:2px){.c2{display:none}}@media (min-width:0){.d0{margin-left:1px}}@media (min-width:1px){.d1{margin-left:1px}}@media (min-width:2px){.d2{margin-left:1px}}',
    '@media (min-width:0){.d0{margin-left:1px}}@media (min-width:1px){.c1{display:none}.d1{margin-left:1px}}@media (min-width:2px){.c2{display:none}.d2{margin-left:1px}}'
  )
);

test(
  // `.x` sets `display` after the first `display` block, which therefore
  // cannot move down, and `.d0` sets `margin-left`, so `.d1` cannot move up.
  'should not join a block of a run with its counterpart across a rule that sets the same property after the later blocks have joined',
  processCSS(
    '@media (min-width:1px){.c1{display:none}}.x{display:block}@media (min-width:2px){.c2{display:none}}@media (min-width:3px){.c3{display:none}}@media (min-width:0){.d0{margin-left:1px}}@media (min-width:1px){.d1{margin-left:1px}}@media (min-width:2px){.d2{margin-left:1px}}@media (min-width:3px){.d3{margin-left:1px}}',
    '@media (min-width:1px){.c1{display:none}}.x{display:block}@media (min-width:0){.d0{margin-left:1px}}@media (min-width:1px){.d1{margin-left:1px}}@media (min-width:2px){.c2{display:none}.d2{margin-left:1px}}@media (min-width:3px){.c3{display:none}.d3{margin-left:1px}}'
  )
);

test(
  // `.c1` moves down to `.d1` but still sets `color` between the two
  // `min-width:9px` blocks, so neither can move to the other.
  'should not join two blocks across a block of a run that moved down between them',
  processCSS(
    '@media (min-width:9px){.q1{color:red}}@media (min-width:1px){.c1{display:none;color:green}}@media (min-width:2px){.c2{display:none}}@media (min-width:0){.d0{margin-left:1px}}@media (min-width:1px){.d1{margin-left:1px}}@media (min-width:2px){.d2{margin-left:1px}}@media (min-width:9px){.q2{color:blue}}',
    '@media (min-width:9px){.q1{color:red}}@media (min-width:0){.d0{margin-left:1px}}@media (min-width:1px){.c1{display:none;color:green}.d1{margin-left:1px}}@media (min-width:2px){.c2{display:none}.d2{margin-left:1px}}@media (min-width:9px){.q2{color:blue}}'
  )
);

test(
  'should join a third equal @media block upward into the block that an earlier down join placed',
  processCSS(
    '@media print{.a{color:red}}.x{top:0}@media print{.b{top:1px}}.y{color:blue}@media print{.c{top:2px}}',
    '.x{top:0}@media print{.a{color:red}.b{top:1px}.c{top:2px}}.y{color:blue}'
  )
);

test(
  // `.x` nests `top`, which the later block sets, and `color`, which the
  // earlier block sets, so neither block can move past it.
  'should not join equal @media blocks when a nested rule between them sets a property from each block',
  passthroughCSS(
    '@media print{.a{color:red}}.x{top:0;.y{color:blue}}@media print{.b{top:2px}}'
  )
);

test(
  'should not join equal @media blocks when a rule inside an at-rule between them sets a conflicting property',
  passthroughCSS(
    '@media print{.a{color:red}}@supports (display:grid){.x{color:blue;top:0}}@media print{.b{top:2px}}'
  )
);

test(
  'should move an earlier equal @media block down when it holds a nested @supports block',
  processCSS(
    '@media print{.a{color:red}@supports (display:grid){.c{width:1px}}}.x{top:0}@media print{.b{top:2px}}',
    '.x{top:0}@media print{.a{color:red}@supports (display:grid){.c{width:1px}}.b{top:2px}}'
  )
);

test(
  'should not move an earlier equal @media block down past a rule that conflicts with its nested @supports block',
  passthroughCSS(
    '@media print{@supports (display:grid){.c{width:1px}}}.x{width:2px;top:0}@media print{.b{top:2px}}'
  )
);

test(
  // The later block takes the earlier block's place, so the comment and
  // indentation that preceded it must stay in front of it. The whitespace
  // before the first rule is incidental and is not asserted.
  'should keep the later block comment and indentation when an equal @media block moves down',
  async () => {
    const { css } = await postcss([plugin]).process(
      '@media print{.a{color:red}}\n.x{top:0}\n  /* later */\n  @media print{.b{top:2px}}',
      { from: undefined }
    );
    assert.ok(
      css.endsWith(
        '.x{top:0}\n  /* later */\n  @media print{.a{color:red}.b{top:2px}}'
      ),
      css
    );
  }
);

test(
  // `p{color:red}` moves up to `p{display:none}` past the block. The block's
  // nested `color` applies only to `div`, so it does not block the move.
  'should move a rule up past an equal @media block whose nested declarations apply only to another element',
  processCSS(
    '@media (min-width:640px){div{@media print{color:red}}}.x{width:2px}p{display:none}@media (min-width:640px){p{width:1px}}p{color:red}',
    '.x{width:2px}p{display:none;color:red}@media (min-width:640px){div{@media print{color:red}}p{width:1px}}'
  )
);

test(
  // The `div` block joins the `print` block above it, so the join records its
  // nested `color`, keyed by `div`. The last block's `span{color:green}` then
  // crosses only writes for other elements and moves up into the first block.
  // A `div` block that joined nothing is recorded by the sweep, so it would
  // not test what the join records.
  'should move an equal @media block up past a joined block whose nested declarations apply only to another element',
  processCSS(
    '@media (min-width:1px){span{top:0}}@media print{a{top:0}}@media print{div{@media (x){color:red}}}@media (min-width:1px){span{color:green}}',
    '@media (min-width:1px){span{top:0;color:green}}@media print{a{top:0}div{@media (x){color:red}}}'
  )
);

test(
  // The first block moves down past `span{color:green}` into the second. Its
  // nested `color` counts under `div`, so the `span` rule does not block it.
  // The second block's `span` declaration does not override the nested
  // `color`, so the answer comes from the moved writes alone.
  'should move an equal @media block down past a rule it does not conflict with once its nested declarations are keyed by element',
  processCSS(
    '@media (min-width:1px){div{@media (x){color:red}}}span{color:green}@media (min-width:1px){span{color:blue}}',
    'span{color:green}@media (min-width:1px){div{@media (x){color:red}}span{color:blue}}'
  )
);

test(
  // The crossed rule targets `div`, the same element as the nested `color`,
  // so the move stays refused and the output is the input.
  'should keep an equal @media block in place when it crosses a rule for the element its nested declaration targets',
  passthroughCSS(
    '@media (min-width:1px){div{@media (x){color:red}}}div{color:green}@media (min-width:1px){div{color:blue}}'
  )
);

test('should produce the same output when equal @media blocks joined downward are processed again', async () => {
  const once = await postcss([plugin]).process(
    '@media print{.a{color:red}}.x{top:0}@media print{.b{top:2px}}',
    { from: undefined }
  );
  const twice = await postcss([plugin]).process(once.css, {
    from: undefined,
  });
  assert.equal(twice.css, once.css);
});
