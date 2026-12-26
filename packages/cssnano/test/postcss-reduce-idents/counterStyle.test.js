import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import postcss from 'postcss';
import {
  processCSSFactory,
  presetEntryPlugin,
} from '../../../../util/testHelpers.js';
const plugin = presetEntryPlugin('reduceIdents');

const { processCSS, passthroughCSS } = processCSSFactory(plugin);

describe('Counter style', () => {
  test(
    'should rename counter styles',
    processCSS(
      '@counter-style custom{system:extends decimal;suffix:"> "}ol{list-style:custom}',
      '@counter-style a{system:extends decimal;suffix:"> "}ol{list-style:a}'
    )
  );

  test(
    'should rename counter styles (uppercase)',
    processCSS(
      '@COUNTER-STYLE custom{system:extends decimal;suffix:"> "}ol{LIST-STYLE:custom}',
      '@COUNTER-STYLE a{system:extends decimal;suffix:"> "}ol{LIST-STYLE:a}'
    )
  );

  test(
    'should rename multiple counter styles & be aware of extensions',
    processCSS(
      '@counter-style custom{system:extends decimal;suffix:"> "}@counter-style custom2{system:extends  custom;prefix:"-"}ol{list-style:custom2}',
      '@counter-style a{system:extends decimal;suffix:"> "}@counter-style b{system:extends  a;prefix:"-"}ol{list-style:b}'
    )
  );

  test(
    'should not touch counter styles that are not referenced in the file',
    passthroughCSS('@counter-style custom{system:extends decimal;suffix:"> "}')
  );

  test(
    'should not rename a descriptor keyword that reads as a counter style name',
    processCSS(
      [
        '@counter-style words{system:cyclic;symbols:"x"}',
        '@counter-style fixed{system:cyclic;symbols:"y"}',
        '@counter-style custom{system:fixed 3;symbols:"0";speak-as:words}',
        'ol{list-style:custom}',
      ].join(''),
      [
        '@counter-style words{system:cyclic;symbols:"x"}',
        '@counter-style fixed{system:cyclic;symbols:"y"}',
        '@counter-style a{system:fixed 3;symbols:"0";speak-as:words}',
        'ol{list-style:a}',
      ].join('')
    )
  );

  test(
    'should not touch list-styles that are not defined in the file',
    passthroughCSS('ol{list-style:custom2}')
  );

  test(
    'should rename a counter style referenced by a fallback descriptor',
    processCSS(
      '@counter-style custom{system:cyclic;symbols:"x"}@counter-style other{system:numeric;symbols:"0" "1";fallback:custom}ol{list-style-type:custom}',
      '@counter-style a{system:cyclic;symbols:"x"}@counter-style other{system:numeric;symbols:"0" "1";fallback:a}ol{list-style-type:a}'
    )
  );

  test(
    'should rename a counter style passed to a counter function',
    processCSS(
      '@counter-style custom{system:cyclic;symbols:"x"}ol{list-style-type:custom}li:before{content:counter(chapter,custom)}',
      '@counter-style a{system:cyclic;symbols:"x"}ol{list-style-type:a}li:before{content:counter(chapter,a)}'
    )
  );

  test(
    'should not rename a counter argument as a counter style',
    processCSS(
      '@counter-style custom{system:cyclic;symbols:"x"}ol{list-style-type:custom}li:before{content:counter(custom,decimal)}',
      '@counter-style a{system:cyclic;symbols:"x"}ol{list-style-type:a}li:before{content:counter(custom,decimal)}'
    )
  );

  test(
    'should not touch a counter style that reads as a list-style keyword',
    passthroughCSS(
      '@counter-style inside{system:cyclic;symbols:"x"}ol{list-style:inside inside}'
    )
  );

  test(
    'should tell a counter apart from the counter style beside it',
    processCSS(
      '@counter-style custom{system:cyclic;symbols:"x"}ol{list-style-type:custom}body{counter-reset:section}h3:before{content:counter(section,custom)}',
      '@counter-style a{system:cyclic;symbols:"x"}ol{list-style-type:a}body{counter-reset:a}h3:before{content:counter(a,a)}'
    )
  );

  test(
    'should rename counter-style with extra whitespace in at-rule params',
    processCSS(
      '@counter-style  custom  {system:cyclic}.one{list-style:custom}',
      '@counter-style  a  {system:cyclic}.one{list-style:a}'
    )
  );

  test(
    'should rename counter-style when a comment precedes the name in the at-rule params',
    processCSS(
      '@counter-style /* c */ custom{system:cyclic}.one{list-style:custom}',
      '@counter-style /* c */ a{system:cyclic}.one{list-style:a}'
    )
  );

  test(
    'should not merge counter styles whose names differ only in case',
    processCSS(
      '@counter-style style{system:cyclic;symbols:"x"}@counter-style STYLE{system:cyclic;symbols:"y"}ol{list-style:style}ul{list-style:STYLE}',
      '@counter-style a{system:cyclic;symbols:"x"}@counter-style b{system:cyclic;symbols:"y"}ol{list-style:a}ul{list-style:b}'
    )
  );

  test(
    'should not rename a counter style referenced with different case than its definition',
    passthroughCSS(
      '@counter-style style{system:cyclic;symbols:"x"}ol{list-style:STYLE}'
    )
  );

  test('should not rename a counter style reference when its definition is in another document', async () => {
    const instance = postcss(plugin);

    const [defined, referenced] = await Promise.all([
      instance.process('@counter-style custom{system:cyclic;symbols:"x"}', {
        from: undefined,
      }),
      instance.process('ol{list-style:custom}', { from: undefined }),
    ]);

    assert.strictEqual(
      defined.css,
      '@counter-style custom{system:cyclic;symbols:"x"}'
    );
    assert.strictEqual(referenced.css, 'ol{list-style:custom}');
  });

  test(
    'should not rename a counter style referenced through a custom property',
    processCSS(
      '@counter-style custom{system:cyclic;symbols:"x"}@counter-style other{system:cyclic;symbols:"y";fallback:var(--custom)}ol{list-style:custom}',
      '@counter-style a{system:cyclic;symbols:"x"}@counter-style other{system:cyclic;symbols:"y";fallback:var(--custom)}ol{list-style:a}'
    )
  );

  test(
    'should not rename a counter style whose name is spelled inside a custom property fallback',
    passthroughCSS(
      '@counter-style --z{system:cyclic;symbols:"x";fallback:var(--z)}ol{list-style:--z}'
    )
  );

  test(
    'should rename a counter style defined with an escaped at-rule name',
    processCSS(
      '@counter-style \\63 ustom{system:cyclic;symbols:"x"}ol{list-style:custom}',
      '@counter-style a{system:cyclic;symbols:"x"}ol{list-style:a}'
    )
  );

  test(
    'should not rename a counter style named after a predefined style',
    passthroughCSS(
      '@counter-style lower-roman{system:cyclic;symbols:"x"}ol{list-style:lower-roman}'
    )
  );

  test(
    'should not rename a counter style named after a predefined disclosure style',
    passthroughCSS(
      '@counter-style disclosure-open{system:cyclic;symbols:"x"}ol{list-style:disclosure-open}'
    )
  );

  test(
    'should not rename a counter style named after the predefined cjk-ideographic style',
    passthroughCSS(
      '@counter-style cjk-ideographic{system:cyclic;symbols:"x"}ol{list-style:cjk-ideographic}'
    )
  );

  test(
    'should not rename a counter style whose name spells a predefined name in uppercase',
    passthroughCSS(
      '@counter-style CJK-IDEOGRAPHIC{system:cyclic;symbols:"x"}ol{list-style:CJK-IDEOGRAPHIC}'
    )
  );

  test(
    'should rename a counter style whose name only folds to a predefined name through a non-ASCII letter',
    processCSS(
      '@counter-style \u212Ahmer{system:cyclic;symbols:"x"}ol{list-style:\u212Ahmer}',
      '@counter-style a{system:cyclic;symbols:"x"}ol{list-style:a}'
    )
  );
});

describe('Counter style names that keep their spelling', () => {
  test(
    'are not taken by renaming while an undefined reference spells one, so nothing is renamed',
    passthroughCSS(
      '@counter-style foo{system:cyclic;symbols:x}.x{list-style:foo}.y{list-style:a}'
    )
  );

  test(
    'are not taken by renaming while a counter() style argument spells one, so nothing is renamed',
    passthroughCSS(
      '@counter-style foo{system:cyclic;symbols:x}.x{list-style:foo}.y{content:counter(n,a)}'
    )
  );

  test(
    'do not include the counter that counter() names',
    processCSS(
      '@counter-style foo{system:cyclic;symbols:x}.x{list-style:foo}.y{content:counter(a)}',
      '@counter-style a{system:cyclic;symbols:x}.x{list-style:a}.y{content:counter(a)}'
    )
  );

  test(
    'do not include a name that is itself renamed',
    processCSS(
      '@counter-style foo{system:cyclic;symbols:x}@counter-style a{system:cyclic;symbols:y}.x{list-style:foo}.y{list-style:a}',
      '@counter-style a{system:cyclic;symbols:x}@counter-style b{system:cyclic;symbols:y}.x{list-style:a}.y{list-style:b}'
    )
  );

  test(
    'are not taken by renaming while an unreferenced definition has one, so nothing is renamed',
    passthroughCSS(
      '@counter-style long{system:cyclic;symbols:x}@counter-style a{system:cyclic;symbols:y}ol{list-style:long}'
    )
  );

  test(
    'are not taken by renaming while a var() fallback spells one, so nothing is renamed',
    passthroughCSS(
      '@counter-style long{system:cyclic;symbols:x}@counter-style a{system:cyclic;symbols:y}ol{list-style:long;list-style-type:var(--x,a)}'
    )
  );
});

test(
  'Counter style names are renamed beside a string marker of the same text',
  processCSS(
    '@counter-style long{system:cyclic;symbols:x}ol{list-style:long}ul{list-style-type:"long"}',
    '@counter-style a{system:cyclic;symbols:x}ol{list-style:a}ul{list-style-type:"long"}'
  )
);

describe('Counter style names outside its own slots', () => {
  test(
    'are not taken by renaming while a custom property spells one, so nothing is renamed',
    passthroughCSS(
      '@counter-style foo{system:cyclic;symbols:x}.x{list-style:foo}.y{--s:a;list-style:var(--s)}'
    )
  );

  test(
    'are renamed in string-set',
    processCSS(
      '@counter-style foo{system:cyclic;symbols:x}.x{list-style:foo}.y{string-set:t counter(n,foo)}',
      '@counter-style a{system:cyclic;symbols:x}.x{list-style:a}.y{string-set:t counter(n,a)}'
    )
  );
});
