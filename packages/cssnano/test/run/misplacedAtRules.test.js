import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import postcss from 'postcss';
import defaultPreset from '../../src/presets/default.js';
import advancedPreset from '../../src/presets/advanced.js';

/**
 * @param {string} css
 * @param {string[]} [disable] plugins the default preset leaves out
 * @returns {Promise<string>}
 */
async function minify(css, disable = []) {
  const result = await postcss(defaultPreset({ disable })).process(css, {
    from: undefined,
  });
  return result.css;
}

/**
 * @param {string} name
 * @param {string} css
 * @param {string} expected
 * @param {string[]} [disable]
 */
function minifies(name, css, expected, disable) {
  test(name, async () => {
    assert.equal(await minify(css, disable), expected);
  });
}

describe('a misplaced @else', () => {
  minifies(
    'should be removed after a style rule that separates it from the group',
    '@media print{a{top:0}}b{}@else{a{color:red}}',
    '@media print{a{top:0}}'
  );
  minifies(
    'should be removed after @scope, which starts no chain',
    '@scope{}@else{a{color:red}}',
    ''
  );
  minifies(
    'should be removed after a declaration',
    'a{top:0;@else{color:red}}',
    'a{top:0}'
  );
  minifies(
    'should be removed after a @media statement, which has no block',
    '@media print;@else{a{color:red}}',
    '@media print'
  );
  minifies(
    'should be removed when nothing precedes it',
    '@else{a{color:red}}',
    ''
  );
  minifies(
    'should be removed with every @else chained to it',
    '@media print{a{top:0}}b{}@else{a{top:1px}}@else{a{top:2px}}',
    '@media print{a{top:0}}'
  );
  minifies(
    'should be removed with discardEmpty off',
    '@media print{a{top:0}}b{}@else{a{color:red}}',
    '@media print{a{top:0}}b{}',
    ['discardEmpty']
  );
  minifies(
    'should be removed when a duplicate rule separates it',
    'a{top:0}@media print{a{top:0}}a{top:0}@else{a{color:red}}',
    '@media print{a{top:0}}a{top:0}'
  );
  minifies(
    'should be removed when an overridden @keyframes separates it',
    '@media print{a{top:0}}@keyframes a{to{top:0}}@else{a{color:red}}@keyframes a{to{top:1px}}',
    '@media print{a{top:0}}@keyframes a{to{top:1px}}'
  );
});

describe('an @else in its chain', () => {
  for (const [reason, css] of [
    ['since it follows @media', '@media print{a{top:0}}@else{a{color:red}}'],
    [
      'since it follows @when',
      '@when media(print){a{top:0}}@else{a{color:red}}',
    ],
    [
      'since it follows a valid @else',
      '@media print{a{top:0}}@else{a{top:1px}}@else{a{top:2px}}',
    ],
    [
      'since a comment does not break the chain',
      '@media print{a{top:0}}/*!c*/@else{a{color:red}}',
    ],
    [
      'since the unknown at-rule may be a preprocessor conditional',
      '@if x{a{top:0}}@else{a{color:red}}',
    ],
  ]) {
    minifies(`should be kept ${reason}`, css, css);
  }

  minifies(
    'should keep both unknown at-rules, since dropping the first would attach the @else to the @media',
    '@media print{a{top:0}}@foo{}@else{b{top:0}}@foo{}',
    '@media print{a{top:0}}@foo{}@else{b{top:0}}@foo{}'
  );
});

describe('an @else among declarations tied by revert-rule', () => {
  for (const [name, css] of [
    [
      'a style rule',
      'a{color:red;@media print{top:0}b{}@else{left:0}color:revert-rule}',
    ],
    [
      'an empty declaration',
      'a{color:red;@media print{top:0}top:;@else{left:0}color:revert-rule}',
    ],
    [
      'a repeated declaration',
      'a{color:red;@media print{top:0}left:0;@else{top:1px}left:0;color:revert-rule}',
    ],
    [
      'an overridden declaration',
      'a{color:red;@media print{top:0}margin-top:0;@else{top:1px}margin:1px;color:revert-rule}',
    ],
  ]) {
    test(`should stay apart from the group before it, after ${name}`, async () => {
      const root = postcss.parse(await minify(css));
      const rule = /** @type {import('postcss').Rule} */ (root.first);
      const at = rule.nodes.findIndex(
        (node) => node.type === 'atrule' && node.name === 'else'
      );
      const before = rule.nodes[at - 1];
      assert.ok(at > 0, 'the @else is kept');
      assert.ok(
        before.type !== 'atrule' || before.name !== 'media',
        String(root)
      );
    });
  }
});

const AT_RULES = ['@import "x.css";', '@namespace q "y";'];

describe('an @import or @namespace that every browser ignores', () => {
  for (const before of [
    'b{}',
    '*{}',
    ':root{}',
    '.b{}',
    '/*!c*/b{}',
    '@media print{}',
    '@font-face{}',
    '@page{}',
    '@MEDIA print{}',
  ]) {
    for (const at of AT_RULES) {
      for (const disable of [[], ['discardEmpty']]) {
        test(`should remove ${at} after ${before}, with ${disable[0] ?? 'nothing'} disabled`, async () => {
          assert.doesNotMatch(
            await minify(before + at, disable),
            /@(import|namespace)/v
          );
        });
      }
    }
  }

  for (const namespace of [
    '@namespace q "y";',
    '@namespace "y";',
    '@namespace url(y);',
    '@namespace q url("y");',
  ]) {
    test(`should remove an @import after ${namespace}`, async () => {
      assert.doesNotMatch(
        await minify(`${namespace}@import "x.css";`),
        /@import/v
      );
    });
  }

  minifies(
    'should let the rules on either side of it merge',
    'a{top:0}@import "x.css";a{left:0}',
    'a{top:0;left:0}'
  );

  test('should remove an @import when discardUnused removes the @namespace before it', async () => {
    const result = await postcss(advancedPreset()).process(
      '@namespace q "y";@import "x.css";',
      { from: undefined }
    );
    assert.equal(result.css, '');
  });
});

describe('an @import or @namespace that every browser applies', () => {
  for (const [before, after] of [
    ['', ''],
    ['/*!c*/', '/*!c*/'],
    ['@charset "utf-8";', ''],
    ['@layer a;', '@layer a;'],
    ['@import "w.css";', '@import "w.css";'],
  ]) {
    for (const at of AT_RULES) {
      minifies(
        `should be kept after ${before || 'nothing'}, with the rest minified: ${at}`,
        `${before}${at}b{ color: #ff0000 }`,
        `${after}${at}b{color:red}`
      );
    }
  }

  minifies(
    'should keep a @namespace after another',
    '@namespace p "z";@namespace q "y";',
    '@namespace p "z";@namespace q "y";'
  );
});

describe('an @import or @namespace after only rules that a browser may reject', () => {
  for (const [name, before, after = before] of [
    ['a pseudo-class rule', ':hover{ }', ':hover{}'],
    ['a selector list', 'a,b{ }', 'a,b{}'],
    ['a compound selector', 'a.b{ }', 'a.b{}'],
    ['a rule with no selector', '{ }', '{}'],
    ['an unknown at-rule', '@unknown{}'],
    ['a @layer block', '@layer a{}'],
    ['a @supports block', '@supports (top:0){}', '@supports(top:0){}'],
    ['a @container block', '@container (width>0){}'],
    ['a @media statement', '@media;'],
    ['a @page rule with a prelude', '@page :first{}'],
    ['a @font-face rule with a prelude', '@font-face foo{}'],
    ['an uppercase @CHARSET', '@CHARSET "a";'],
    ['a stray semicolon', ';b{}'],
    ['a stray semicolon after a @layer statement', '@layer a;;b{}'],
    ['a top-level declaration', 'x:y;a{}'],
  ]) {
    for (const at of AT_RULES) {
      test(`should be kept after ${name}, with every rule: ${at}`, async () => {
        const result = await postcss(defaultPreset()).process(
          `${before} ${at} b{ color: #ff0000 }`,
          { from: undefined }
        );
        assert.equal(result.css, `${after}${at}b{color:red}`);
        assert.equal(result.warnings().length, 1);
      });
    }
  }

  minifies(
    'should keep a @layer statement between two @import rules',
    '@import "w.css";@layer a;@import "x.css";a{}',
    '@import "w.css";@layer a;@import "x.css";a{}'
  );

  minifies(
    'should keep an @import that a stray semicolon covers',
    'a{};@import "x.css";@media print{b{top:0}}',
    ';@import "x.css";@media print{b{top:0}}'
  );

  minifies(
    'should keep two equal rules on either side of the @import',
    ':hover{top:0}@import "x.css";:hover{top:0}',
    ':hover{top:0}@import "x.css";:hover{top:0}'
  );

  minifies(
    'should keep an overridden @keyframes',
    '@unknown{}@keyframes a{to{top:0}}@keyframes a{to{top:1px}}@import "x.css";',
    '@unknown{}@keyframes a{to{top:0}}@keyframes a{to{top:1px}}@import "x.css";'
  );

  test('should keep an unused @keyframes in the advanced preset', async () => {
    const css = '@keyframes a{to{top:0}}@import "x.css";';
    const result = await postcss(advancedPreset()).process(css, {
      from: undefined,
    });
    assert.equal(result.css, css);
  });

  test('should warn at the @import', async () => {
    const result = await postcss(defaultPreset()).process(
      ':hover{}@import "x.css";',
      { from: undefined }
    );
    assert.equal(
      result.warnings()[0].text,
      'cssnano kept every rule, since removing or merging one could change whether this @import applies. Move it to the top of the style sheet.'
    );
  });
});

describe('an empty at-rule before an @import', () => {
  minifies(
    'should be removed with an ignored @import',
    '@font-face{}@import "x.css";',
    ''
  );

  minifies(
    'should be kept when its prelude may be invalid',
    '@page :foo{}@import "x.css";',
    '@page :foo{}@import "x.css";'
  );
});
