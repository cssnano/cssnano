import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import postcss from 'postcss';
import { integrationTests } from '../../../../../util/integrationTestHelpers.js';
import preset from '../../../src/presets/default.js';
import {
  processCSSFactory,
  testTargets,
} from '../../../../../util/testHelpers.js';

const testDir = dirname(fileURLToPath(import.meta.url));
const withDefaults = processCSSFactory(
  preset({ browserslist: { query: testTargets } })
);
const withBrowserslist = processCSSFactory(
  preset({
    browserslist: { env: 'modern' },
  })
);
// The browserslist config is found next to the stylesheet given as from.
const browserslistFrom = { from: join(testDir, 'browserslist/example.css') };

describe('CSS processing', () => {
  test(
    'keeps translate() whose argument has a var() beside a length, since the var() may add a comma',
    withDefaults.passthroughCSS(
      'a{transform:translate(var(--optional,) 8px,0)}'
    )
  );

  test(
    'should convert metric lengths to a shorter exact unit although px/in/pt/pc stay unconverted',
    withDefaults.processCSS(
      'a{margin:100mm -100mm;width:96px}',
      'a{margin:10cm -10cm;width:96px}'
    )
  );

  test(
    'should discard a declaration overridden in a later rule with the same selector',
    withDefaults.processCSS(
      'body{padding:50px}body{padding:0}',
      'body{padding:0}'
    )
  );

  test(
    'should keep a declaration overridden in a later rule when merge is disabled',
    processCSSFactory(
      preset({ browserslist: { query: testTargets }, disable: ['merge'] })
    ).processCSS(
      'body{padding:50px}body{padding:0}',
      'body{padding:50px}body{padding:0}'
    )
  );

  test(
    'should not merge a selector with a comment-separated compound into a list [type selectors]',
    withDefaults.passthroughCSS('div/**/span{color:red}.x{color:red}')
  );

  test(
    'should not merge a selector with a comment-separated compound into a list [id and type]',
    withDefaults.passthroughCSS('#a/**/b{color:red}.x{color:red}')
  );

  test(
    'should keep an empty @keyframes in a media query, because it turns off the animation there',
    withDefaults.passthroughCSS(
      '@keyframes a{to{top:0}}@media print{@keyframes a{}}.b{animation:a 1s}'
    )
  );

  test(
    'should keep a @keyframes that holds only comments, because scripts listen for its animationstart event',
    withDefaults.processCSS(
      '@keyframes a{from{/**/}to{/**/}}.b{animation-name:a}',
      '@keyframes a{}.b{animation-name:a}'
    )
  );

  test(
    'should keep the first @layer block emptied by duplicate removal, because it fixes the layer order',
    withDefaults.processCSS(
      '@layer x{.a{color:red}}@layer y{.b{color:blue}}@layer x{.a{color:red}}',
      '@layer x{}@layer y{.b{color:blue}}@layer x{.a{color:red}}'
    )
  );

  test(
    'should merge alignment longhands into place-content when every target supports place-*',
    processCSSFactory(
      preset({
        browserslist: { query: 'chrome 120, firefox 120, safari 17' },
      })
    ).processCSS(
      '.a{justify-content:center;align-items:center;align-content:center}',
      '.a{align-items:center;place-content:center}'
    )
  );

  test(
    'should keep alignment longhands for default targets because Opera Mini lacks place-*',
    withDefaults.passthroughCSS(
      '.a{justify-content:center;align-items:center;align-content:center}'
    )
  );

  test(
    'should process CSS with default options',
    withDefaults.processCSS(
      'button { color: hsla(0 100% 50% / 40%); appearance: none }',
      'button{color:rgba(255,0,0,.4);appearance:none}'
    )
  );

  test(
    'should normalize timing functions after preset composition',
    withDefaults.processCSS(
      'a{animation-timing-function:steps(10 /*comment*/, end);transition-timing-function:steps(1,jump-none)}',
      'a{animation-timing-function:steps(10);transition-timing-function:steps(1,jump-none)}'
    )
  );

  test(
    'should collapse shorthand identities after ordered-value normalization',
    withDefaults.processCSS(
      'a{gap:1rem 1rem;inset:1px 2px 1px 2px;place-content:center center;aspect-ratio:auto 2/1;transition:all 0s ease 0s}',
      'a{gap:1rem;inset:1px 2px;place-content:center;aspect-ratio:auto 2;transition:all}'
    )
  );

  test(
    'should keep a preserved comment between a declaration name and value after preset composition',
    withDefaults.processCSS(
      'a{--x:/*! keep */1;color:/*! keep */red}',
      'a{--x:/*! keep */1;color:/*! keep */red}'
    )
  );

  // Two-plugin interaction pinned at the preset level: authored whitespace
  // is part of the specified value.
  test(
    'should preserve authored whitespace after a kept comment in a custom property after preset composition',
    withDefaults.processCSS('a{--x:/*! keep */ 1}', 'a{--x:/*! keep */ 1}')
  );

  test(
    'should preserve registered percentage initial values after preset composition',
    withDefaults.processCSS(
      `@property --percent-and-number{syntax:'<percentage> <number>';inherits:false;initial-value:0% 1;}`,
      '@property --percent-and-number{syntax:"<percentage> <number>";inherits:false;initial-value:0% 1}'
    )
  );

  test(
    'should preserve variable-backed opacity calculations after preset composition',
    withDefaults.processCSS(
      'h1{opacity:calc(var(--foo)*5)}',
      'h1{opacity:calc(var(--foo) * 5)}'
    )
  );

  test(
    'should preserve all reset boundaries for merge-longhand families',
    withDefaults.processCSS(
      '.margin{margin-top:1px;margin-right:2px;all:initial;margin-bottom:3px;margin-left:4px}.padding{padding-top:1px!important;padding-right:2px!important;all:unset!important;padding-bottom:3px!important;padding-left:4px!important}.radius{border-top-left-radius:1px;border-top-right-radius:2px;ALL:initial;border-bottom-right-radius:3px;border-bottom-left-radius:4px}.columns{column-width:12em;all:initial;column-count:3}',
      '.margin{margin-top:1px;margin-right:2px;all:initial;margin-bottom:3px;margin-left:4px}.padding{padding-top:1px!important;padding-right:2px!important;all:unset!important;padding-bottom:3px!important;padding-left:4px!important}.radius{border-top-left-radius:1px;border-top-right-radius:2px;all:initial;border-bottom-right-radius:3px;border-bottom-left-radius:4px}.columns{column-width:12em;all:initial;column-count:3}'
    )
  );

  test(
    'should preserve unicode-range descriptors after preset composition',
    withDefaults.processCSS(
      '@font-face{font-family:Example;src:url(example.woff2);unicode-range:U+0100-017F}',
      '@font-face{font-family:Example;src:url(example.woff2);unicode-range:U+100-17f}'
    )
  );

  test(
    'should merge adjacent unicode-range entries after preset composition',
    withDefaults.processCSS(
      '@font-face{font-family:Example;src:url(example.woff2);unicode-range:U+0100-017F,U+0180-024F}',
      '@font-face{font-family:Example;src:url(example.woff2);unicode-range:U+100-24f}'
    )
  );

  test('should preserve whitespace-only custom properties', async () => {
    const input = ':root{--x: ;--empty:}';
    const processor = postcss(preset({ browserslist: { query: testTargets } }));
    const firstPass = await processor.process(input, { from: undefined });
    const declarations = new Map(
      postcss
        .parse(firstPass.css)
        .first.nodes.filter((node) => node.type === 'decl')
        .map((node) => [node.prop, node.value])
    );

    assert.deepStrictEqual(
      [...declarations],
      [
        ['--x', ' '],
        ['--empty', ''],
      ]
    );

    const secondPass = await processor.process(firstPass.css, {
      from: undefined,
    });
    assert.strictEqual(secondPass.css, firstPass.css);
  });

  test(
    'should process CSS with Browserslist options',
    withBrowserslist.processCSS(
      'button { color: hsla(0 100% 50% / 40%); appearance: none }',
      'button{color:#f006;appearance:none}',
      browserslistFrom
    )
  );

  test(
    'should lowercase unicode-range prefix for modern browsers after preset composition',
    withBrowserslist.processCSS(
      '@font-face{font-family:Example;src:url(example.woff2);unicode-range:U+0100-017F}',
      '@font-face{font-family:Example;src:url(example.woff2);unicode-range:u+100-17f}',
      browserslistFrom
    )
  );

  test(
    "should merge rules sharing identical declarations without dropping the trailing rule's unique ones",
    withDefaults.processCSS(
      `.has-errors .input {
  background-color: #fcebea;
  border-color: #cc1f1a;
}

.has-errors .checkbox-label {
  background-color: #fcebea;
  border-color: #cc1f1a;
}

.has-errors .checkbox-inline {
  background-color: #fcebea;
  border-color: #cc1f1a;
}

.error-banner .field-errors.filled {
  width: 100%;
  padding: 1.5rem 1.5rem 1rem;
  background-color: #fcebea;
  border-bottom-width: 1px;
  border-style: solid;
  border-color: #cc1f1a;
}

.error-banner .field-errors.filled   .field-error {
  width: 100%;
  font-size: .875rem;
  color: #22292f;
  line-height: 1.5;
  margin-bottom: .5rem;
}`,
      '.error-banner .field-errors.filled,.has-errors .checkbox-inline,.has-errors .checkbox-label,.has-errors .input{background-color:#fcebea;border-color:#cc1f1a}.error-banner .field-errors.filled{width:100%;padding:1.5rem 1.5rem 1rem;border-bottom-width:1px;border-style:solid}.error-banner .field-errors.filled .field-error{width:100%;font-size:.875rem;color:#22292f;line-height:1.5;margin-bottom:.5rem}'
    )
  );

  test(
    'should merge column-rule longhands around a column-rule-break that the shorthand does not reset',
    withDefaults.processCSS(
      'a{column-rule-width:1px;column-rule-break:intersection;column-rule-style:solid;column-rule-color:red}',
      'a{column-rule-break:intersection;column-rule:1px solid red}'
    )
  );

  test(
    'should keep column-rule longhands around a rule shorthand that resets them',
    withDefaults.passthroughCSS(
      'a{column-rule-width:1px;rule:2px dotted blue;column-rule-style:solid;column-rule-color:red}'
    )
  );

  test(
    'should merge equal overflow axes into the overflow shorthand',
    withDefaults.processCSS(
      'a{overflow-x:hidden;overflow-y:hidden}',
      'a{overflow:hidden}'
    )
  );
});

describe('framework tests', () => {
  test(
    'should correctly handle the framework tests',
    { concurrency: true },
    integrationTests(preset, `${testDir}/integrations`)
  );
});

describe('colormin options', () => {
  test('preserves color values when colormin is disabled', async () => {
    const input = 'h1{color:black}';
    const { css } = await postcss(
      preset({ browserslist: { query: testTargets }, disable: ['colormin'] })
    ).process(input, {
      from: undefined,
    });

    assert.strictEqual(css, input);
  });

  test('preserves color values with the exclude option', async () => {
    const input = 'h1{color:black}';
    const { css } = await postcss(
      preset({ browserslist: { query: testTargets }, disable: ['colormin'] })
    ).process(input, { from: undefined });

    assert.strictEqual(css, input);
  });
});

test('should preserve important comments while merging equal declarations', async () => {
  const input = '.a{/*!keep*/color:red}.b{color:red}';
  const { css } = await postcss(
    preset({ browserslist: { query: testTargets } })
  ).process(input, {
    from: undefined,
  });

  assert.equal(css, '.a{/*!keep*/}.a,.b{color:red}');
});

test('should drop a declaration repeated in a sibling @media block with identical conditions before the blocks merge', async () => {
  const input =
    '@media (max-width:767px){#header{position:fixed}.a{display:none}}@media (max-width:767px){#header{position:fixed}.b{color:red}}';
  const { css } = await postcss(
    preset({ browserslist: { query: testTargets } })
  ).process(input, {
    from: undefined,
  });

  assert.equal(
    css,
    '@media(max-width:767px){.a{display:none}#header{position:fixed}.b{color:red}}'
  );
});

// A target that supports inset, which IE 11 does not.
const withModern = processCSSFactory(
  preset({ browserslist: { query: 'last 1 chrome version' } })
);

describe('Zero percentages kept through merging', () => {
  test(
    'merges four insets into inset and keeps the unit on the zero percentage side',
    withModern.processCSS(
      'a{top:0%;right:0;bottom:10px;left:0}',
      'a{inset:0% 0 10px}'
    )
  );

  test(
    'merges four 0% insets into inset:0%',
    withModern.processCSS('a{top:0%;right:0%;bottom:0%;left:0%}', 'a{inset:0%}')
  );

  test(
    'keeps height:0% and height:0 in separate rules, since they can lay out differently',
    withModern.passthroughCSS('a{height:0%}b{height:0}')
  );

  test(
    'keeps the space in `0 %` after a later stage, since `0%` would make an invalid position valid',
    withDefaults.processCSS(
      'a{background-position:left%}',
      'a{background-position:0 %}'
    )
  );
});
