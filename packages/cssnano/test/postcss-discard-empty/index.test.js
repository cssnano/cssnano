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

  test('should remove empty @ rules (2)', processCSS('@font-face {}', ''));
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

  test(
    'should preserve an empty @keyframes, which overrides an earlier one',
    passthroughCSS(
      '@keyframes a{to{top:0}}@media print{@keyframes a{}}.b{animation:a 1s}'
    )
  );

  test(
    'should preserve an empty @-webkit-keyframes, which overrides an earlier one',
    passthroughCSS(
      '@-webkit-keyframes a{to{top:0}}@media print{@-webkit-keyframes a{}}'
    )
  );

  test(
    'should preserve a @keyframes that holds only empty keyframes, without them',
    processCSS(
      '@keyframes a{to{top:0}}@media print{@keyframes a{from{}to{}}}',
      '@keyframes a{to{top:0}}@media print{@keyframes a{}}'
    )
  );

  test(
    'should preserve an empty @position-try, which overrides an earlier one',
    passthroughCSS('@position-try --a{top:0}@media print{@position-try --a{}}')
  );

  test(
    'should preserve an empty @function, which overrides an earlier one',
    passthroughCSS('@function --a(){result:1px}@media print{@function --a(){}}')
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
    'should discard an empty @keyframes without a name, which overrides nothing',
    processCSS('@keyframes{}', '')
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
