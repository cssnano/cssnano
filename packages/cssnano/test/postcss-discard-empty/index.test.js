import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  processCSSFactory,
  presetEntryPlugin,
} from '../../../../util/testHelpers.js';
const discardEmptyPlugin = presetEntryPlugin('discardEmpty');

const { passthroughCSS, processCSS, processor } =
  processCSSFactory(discardEmptyPlugin);

const removalFixture = 'h1{}.hot{}.a.b{}{}@media screen, print{h1,h2{}}';

const removedSelectors = ['h1', '.hot', '.a.b', '', 'h1,h2'];

const removalCount = 6;

describe('Remove', () => {
  test('should remove empty @ rules', processCSS('@font-face;', ''));

  test(
    'should remove an empty @scope and @starting-style, which only group style rules',
    processCSS('@scope (.a){}@starting-style{}', '')
  );

  test('should remove an empty anonymous layer', processCSS('@layer{}', ''));
});

describe('Mangle', () => {
  test(
    'should not mangle @ rules with decls',
    passthroughCSS('@font-face {font-family: Helvetica}')
  );

  test(
    'should not mangle @ rules with parameters',
    passthroughCSS('@charset "utf-8";')
  );
});

describe('Remove', () => {
  test('should remove empty rules', processCSS('h1{}h2{}h4{}h5,h6{}', ''));

  test('should remove empty declarations', processCSS('h1{color:}', ''));

  test('should remove null selectors', processCSS('{color:blue}', ''));

  test(
    'should remove null selectors in media queries',
    processCSS('@media screen, print {{}}', '')
  );

  test(
    'should remove empty media queries',
    processCSS('@media screen, print {h1,h2{}}', '')
  );
});

test(
  'should not be responsible for removing comments',
  passthroughCSS('h1{/*comment*/}')
);

describe('Preserve', () => {
  test(
    'should preserve empty custom properties',
    passthroughCSS('*{--tw-shadow:; --something-else: ;}')
  );

  test(
    'should preserve an empty custom property whose dashes are escaped',
    passthroughCSS('h1{\\--x:;color:red}')
  );

  test(
    'should preserve an empty initial-value, which registers an empty value',
    passthroughCSS('@property --a{syntax:"*";inherits:false;initial-value: ;}')
  );

  test(
    'should preserve an empty INITIAL-VALUE, since names ignore case',
    passthroughCSS('@property --a{syntax:"*";inherits:false;INITIAL-VALUE: ;}')
  );

  test(
    'should preserve an empty result, which makes a function return nothing',
    passthroughCSS('@function --a(){result: ;}')
  );

  test(
    'should preserve an empty nested result, which overrides the one before it',
    passthroughCSS('@function --a(){result:1px;@media print{result: ;}}')
  );

  for (const css of [
    '@keyframes a{to{top:0}}@media print{@keyframes a{}}',
    '@-webkit-keyframes a{to{top:0}}@media print{@-webkit-keyframes a{}}',
    '@position-try --a{top:0}@media print{@position-try --a{}}',
    '@function --a(){result:1px}@media print{@function --a(){}}',
    '@view-transition{navigation:auto}@media print{@view-transition{}}',
  ]) {
    test(
      `should preserve an empty at-rule that overrides an earlier one: ${css}`,
      passthroughCSS(css)
    );
  }

  test(
    'should preserve a @keyframes that holds only empty keyframes, since its animation still fires events',
    processCSS('@keyframes a{from{}to{}}', '@keyframes a{}')
  );

  test(
    'should preserve an empty unknown at-rule, which may have an effect',
    passthroughCSS('@unknown a{}')
  );

  test(
    'should preserve empty layers',
    passthroughCSS(`@layer a {}
@layer b {}

@layer b {
  foo {
    color: red;
  }
}

@layer a {
  bar {
    color: green;
  }
  }`)
  );
});

describe('Discard', () => {
  test(
    'should discard empty rules and at-rules',
    processCSS(removalFixture, '')
  );

  test(
    'should discard an empty layer block whose order an earlier block fixed',
    processCSS('@layer a{h1{color:red}}@layer a{}', '@layer a{h1{color:red}}')
  );

  test(
    'should discard an empty dotted layer block after its earlier declaration',
    processCSS(
      '@layer a.b{h1{color:red}}@layer a.b{}',
      '@layer a.b{h1{color:red}}'
    )
  );

  test(
    'should discard an empty parent layer block once a nested layer named it',
    processCSS(
      '@layer a.b{h1{color:red}}@layer a{}',
      '@layer a.b{h1{color:red}}'
    )
  );

  test(
    'should keep an empty layer block whose name only equals an escaped dot name segment',
    passthroughCSS('@layer a\\.b{h1{color:red}}@layer a{}@layer b{}')
  );
});

test('should identify removal messages by plugin', async () => {
  const result = await processor(removalFixture);

  assert.deepStrictEqual(
    result.messages.map(({ plugin }) => plugin),
    Array.from({ length: removalCount }, () => 'postcss-discard-empty')
  );
});

test('should classify discarded nodes as removal messages', async () => {
  const result = await processor(removalFixture);

  assert.deepStrictEqual(
    result.messages.map(({ type }) => type),
    Array.from({ length: removalCount }, () => 'removal')
  );
});

describe('Report', () => {
  test('should report selectors for discarded rules', async () => {
    const result = await processor(removalFixture);

    assert.deepStrictEqual(
      result.messages
        .map(({ node }) => node.selector)
        .filter((selector) => selector !== undefined),
      removedSelectors
    );
  });

  test('should not report unexpected selectors for discarded rules', async () => {
    const result = await processor(removalFixture);

    assert.ok(
      result.messages
        .map(({ node }) => node.selector)
        .filter((selector) => selector !== undefined)
        .every((selector) => removedSelectors.includes(selector))
    );
  });
});

test('should use the postcss plugin api');

describe('cross-tool regressions', () => {
  // lightningcss#1222: bare @layer ordering declaration must not be dropped
  test(
    'should preserve a bare @layer ordering declaration before block layers',
    passthroughCSS(
      '@layer base, components;@layer base{h1{color:red}}@layer components{h2{color:blue}}'
    )
  );

  // Standalone @layer declaration without any following blocks must survive
  test(
    'should preserve a standalone @layer ordering declaration',
    passthroughCSS('@layer reset, base, components;')
  );
});

test(
  'should preserve @contents, a statement outside the at-rule table that has an effect',
  passthroughCSS('@mixin --m(){@contents;}')
);

test(
  'should preserve an unknown statement at-rule with no prelude, which may have an effect',
  passthroughCSS('@unknown;')
);

test(
  'should preserve an empty @media that an @else follows, which belongs to it',
  passthroughCSS('@media print{}@else{a{color:red}}')
);

test(
  'should preserve an empty @media that an @else follows after a comment',
  passthroughCSS('@media print{}/*c*/@else{a{color:red}}')
);

test(
  'should preserve a nested empty @media that an @else follows',
  passthroughCSS('a{@media print{}@else{color:red}}')
);

test(
  'should remove an empty @media that another @media separates from an @else',
  processCSS(
    '@media print{}@media screen{}@else{a{color:red}}',
    '@media screen{}@else{a{color:red}}'
  )
);

describe('a definition that never replaces an earlier one', () => {
  for (const css of ['@font-face{}', '@page{}', '@page :first{}']) {
    test(`should be removed when empty: ${css}`, processCSS(css, ''));
  }

  test(
    'should leave nothing of a group that holds only an empty @font-face',
    processCSS('@media print{@font-face{}}', '')
  );

  test(
    'should keep a @page with a margin rule, which is not empty',
    passthroughCSS('@page{@top-left{}}')
  );
});

test(
  'should preserve an empty @property, since other definitions may override an earlier one',
  passthroughCSS('@property --a{}')
);

test(
  'should preserve an empty @counter-style, since other definitions may override an earlier one',
  passthroughCSS('@counter-style a{}')
);
