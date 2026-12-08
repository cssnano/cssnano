import { test } from 'node:test';
import { processCSSFactory } from '../../../../../util/testHelpers.js';
import { onlyTransform } from '../onlyTransform.js';
const plugin = onlyTransform(['mergeRules']);

const { processCSS, passthroughCSS } = processCSSFactory(plugin);

test(
  'should join media blocks across a keyframes block, which cascades no rule',
  processCSS(
    '@media print{.a{color:red}}@keyframes k{0%{top:0}}@media print{.b{color:green}}',
    '@media print{.a{color:red}.b{color:green}}@keyframes k{0%{top:0}}'
  )
);

test(
  'should join media blocks across a font-face block and a rule it does not conflict with',
  processCSS(
    '@media print{.a{color:red}}.c{top:0}@font-face{font-family:x}@media print{.b{color:green}}',
    '@media print{.a{color:red}.b{color:green}}.c{top:0}@font-face{font-family:x}'
  )
);

test(
  'should join media blocks across a layer statement, which moves no style rule into a layer',
  processCSS(
    '@media print{.a{color:red}}@layer x;@media print{.b{color:green}}',
    '@media print{.a{color:red}.b{color:green}}@layer x'
  )
);

test(
  'should not join rules across an unknown at-rule statement',
  passthroughCSS('.a{color:red}@foo bar;.b{color:red}')
);

test(
  'should not join media blocks across an unknown at-rule statement',
  passthroughCSS(
    '@media print{.a{color:red}}@foo bar;@media print{.b{color:green}}'
  )
);

test(
  'should not join rules across a layer block, which the rules inside it do not share a layer with',
  passthroughCSS('.a{color:red}@layer x{.b{color:red}}.c{color:red}')
);

test(
  'should not share a rule group across an unknown at-rule statement',
  processCSS(
    '.a{color:red;top:0}@foo bar;.b{color:red;top:0}.c{color:red;top:0}',
    '.a{color:red;top:0}@foo bar;.b,.c{color:red;top:0}'
  )
);

test(
  'should join rules across a keyframes block, whose selectors cascade no style rule',
  processCSS(
    '.a{color:red}@keyframes k{0%{top:0}}.b{color:red}',
    '@keyframes k{0%{top:0}}.a,.b{color:red}'
  )
);

// The last @keyframes of a name wins, so the block cannot carry its own past
// the other one.
test(
  'should not move a media block that holds a keyframes past another of the same name',
  passthroughCSS(
    '@media screen{@keyframes k{0%{top:0}}}@keyframes k{0%{top:1px}}.a{color:red}@media screen{.a{color:blue}}'
  )
);

// Layers are ordered by first appearance, so moving the block would reorder
// layers a and b.
test(
  'should not move a media block that holds a layer statement past another layer statement',
  passthroughCSS(
    '@media screen{@layer b;}@layer a;.a{color:red}@media screen{.a{color:blue}}'
  )
);

test(
  'should move a later media block up into one that holds a keyframes, which stays in place',
  processCSS(
    '@media print{@keyframes k{0%{top:0}}}@keyframes k{0%{top:1px}}@media print{.b{color:green}}',
    '@media print{@keyframes k{0%{top:0}}.b{color:green}}@keyframes k{0%{top:1px}}'
  )
);

// Both queries can match at once, so the order of the two `k` decides which wins.
test(
  'should not move a keyframes past one of the same name inside another media block',
  passthroughCSS(
    '@media screen{@keyframes k{0%{top:0}}}@media (min-width:1px){@keyframes k{0%{top:1px}}}.a{color:red}@media screen{.a{color:blue}}'
  )
);

// Browsers that know both spellings let the last one win.
test(
  'should not move a keyframes past a vendor-prefixed keyframes',
  passthroughCSS(
    '@media screen{@keyframes k{0%{top:0}}}@-webkit-keyframes k{0%{top:1px}}.a{color:red}@media screen{.a{color:blue}}'
  )
);

// Moving the first block down would carry its `k` past the other one, even
// though a later rule overrides the write between them.
test(
  'should not move a keyframes down past one of the same name',
  passthroughCSS(
    '@media print{@keyframes k{0%{top:0}}.a{width:1px}}@keyframes k{0%{top:1px}}.a{width:2px}@media print{.a{width:3px}}'
  )
);

for (const atRule of [
  '@-ms-viewport{width:device-width}',
  '@view-transition{navigation:auto}',
  '@position-try --p{top:0}',
  '@color-profile --p{src:url(p.icc)}',
]) {
  test(
    `should join rules across ${atRule}, whose declarations cascade to no element from there`,
    processCSS(
      `.a{color:red}${atRule}.b{color:red}`,
      `${atRule}.a,.b{color:red}`
    )
  );
}

// The last position try of a name wins.
test(
  'should not move a media block that holds a position try past another',
  passthroughCSS(
    '@media screen{@position-try --p{top:0}}@position-try --p{top:1px}.a{color:red}@media screen{.a{color:blue}}'
  )
);

// Browsers that know both spellings let the last viewport rule win.
test(
  'should not move a media block that holds an -ms-viewport down past a viewport',
  passthroughCSS(
    '@media x{@-ms-viewport{width:device-width}}.a{top:1px}@viewport{width:500px}@media x{.a{top:0}}'
  )
);

// An unknown block might hold rules that cascade with those around it, even
// when what it holds now is transparent.
test(
  'should not join rules across an unknown at-rule block that holds no rule',
  passthroughCSS('.a{color:red}@foo{@font-face{font-family:x}}.b{color:red}')
);

// The rule list cannot see what an unknown statement inside @media does, so
// a separator at any depth keeps the rules around the block apart.
test(
  'should not join rules across a media block that holds an unknown at-rule statement',
  passthroughCSS('.a{color:red}@media print{@foo bar;}.b{color:red}')
);
