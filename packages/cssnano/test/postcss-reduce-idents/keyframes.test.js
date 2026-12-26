import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import postcss from 'postcss';
import {
  processCSSFactory,
  presetEntryPlugin,
} from '../../../../util/testHelpers.js';
const plugin = presetEntryPlugin('reduceIdents');

const { processCSS, passthroughCSS } = processCSSFactory(plugin);

describe('Keyframes', () => {
  test(
    'should rename keyframes',
    processCSS(
      '@keyframes whiteToBlack{0%{color:#fff}to{color:#000}}.one{animation-name:whiteToBlack}',
      '@keyframes a{0%{color:#fff}to{color:#000}}.one{animation-name:a}'
    )
  );

  test(
    'should rename keyframes (uppercase)',
    processCSS(
      '@KEYFRAMES whiteToBlack{0%{color:#fff}to{color:#000}}.one{ANIMATION-NAME:whiteToBlack}',
      '@KEYFRAMES a{0%{color:#fff}to{color:#000}}.one{ANIMATION-NAME:a}'
    )
  );

  test(
    'should rename multiple keyframes',
    processCSS(
      '@keyframes whiteToBlack{0%{color:#fff}to{color:#000}}@keyframes fadeOut{0%{opacity:1}to{opacity:0}}.one{animation-name:whiteToBlack}.two{animation-name:fadeOut}',
      '@keyframes a{0%{color:#fff}to{color:#000}}@keyframes b{0%{opacity:1}to{opacity:0}}.one{animation-name:a}.two{animation-name:b}'
    )
  );

  test(
    'should rename multiple keyframes (uppercase)',
    processCSS(
      '@KEYFRAMES whiteToBlack{0%{color:#fff}to{color:#000}}@KEYFRAMES fadeOut{0%{opacity:1}to{opacity:0}}.one{animation-name:whiteToBlack}.two{animation-name:fadeOut}',
      '@KEYFRAMES a{0%{color:#fff}to{color:#000}}@KEYFRAMES b{0%{opacity:1}to{opacity:0}}.one{animation-name:a}.two{animation-name:b}'
    )
  );

  test(
    'should reuse the same animation name for vendor prefixed keyframes',
    processCSS(
      '@-webkit-keyframes whiteToBlack{0%{color:#fff}to{color:#000}}@keyframes whiteToBlack{0%{color:#fff}to{color:#000}}div{-webkit-animation-name:whiteToBlack;animation-name:whiteToBlack}',
      '@-webkit-keyframes a{0%{color:#fff}to{color:#000}}@keyframes a{0%{color:#fff}to{color:#000}}div{-webkit-animation-name:a;animation-name:a}'
    )
  );

  test(
    'should reuse the same animation name for vendor prefixed keyframes #1',
    processCSS(
      '@-WEBKIT-KEYFRAMES whiteToBlack{0%{color:#fff}to{color:#000}}@KEYFRAMES whiteToBlack{0%{color:#fff}to{color:#000}}div{-webkit-animation-name:whiteToBlack;animation-name:whiteToBlack}',
      '@-WEBKIT-KEYFRAMES a{0%{color:#fff}to{color:#000}}@KEYFRAMES a{0%{color:#fff}to{color:#000}}div{-webkit-animation-name:a;animation-name:a}'
    )
  );

  test(
    'should support multiple animations',
    processCSS(
      '@keyframes one{0%{transform:rotate(0deg)}to{transform:rotate(360deg)}}@keyframes two{0%{border-width:0;opacity:0}}.loader{animation:one  1250ms  infinite linear, two .3s ease-out both}',
      '@keyframes a{0%{transform:rotate(0deg)}to{transform:rotate(360deg)}}@keyframes b{0%{border-width:0;opacity:0}}.loader{animation:a  1250ms  infinite linear, b .3s ease-out both}'
    )
  );

  test(
    'should support multiple animations (uppercase)',
    processCSS(
      '@KEYFRAMES one{0%{transform:rotate(0deg)}to{transform:rotate(360deg)}}@KEYFRAMES two{0%{border-width:0;opacity:0}}.loader{animation:one  1250ms  infinite linear, two .3s ease-out both}',
      '@KEYFRAMES a{0%{transform:rotate(0deg)}to{transform:rotate(360deg)}}@KEYFRAMES b{0%{border-width:0;opacity:0}}.loader{animation:a  1250ms  infinite linear, b .3s ease-out both}'
    )
  );

  test(
    'should not touch animation names that are not defined in the file',
    passthroughCSS('.one{animation-name:fadeInUp}')
  );

  test(
    'should not touch animation names that are not defined in the file (uppercase)',
    passthroughCSS('.one{ANIMATION-NAME:fadeInUp}')
  );

  test(
    'should not touch keyframes that are not referenced in the file',
    passthroughCSS('@keyframes whiteToBlack{0%{color:#fff}to{color:#000}}')
  );

  test(
    'should not touch keyframes & animation names, combined',
    passthroughCSS(
      '@keyframes whiteToBlack{0%{color:#fff}to{color:#000}}.one{animation-name:fadeInUp}'
    )
  );

  test(
    'should not rename a keyframes name referenced through a custom property',
    passthroughCSS(
      '@keyframes fade{from{opacity:0}}.a{animation-name:var(--fade)}'
    )
  );

  test(
    'should not rename a keyframes name referenced through env()',
    passthroughCSS(
      '@keyframes fade{from{opacity:0}}.a{animation-name:env(--fade)}'
    )
  );

  test(
    'should not rename a keyframes name spelled inside a custom property fallback',
    passthroughCSS(
      '@keyframes fade{from{opacity:0}}.a{animation-name:fade}.b{animation-name:var(--x, fade)}'
    )
  );

  test(
    'should rename a keyframes name defined with an escaped at-rule name',
    processCSS(
      '@keyframes \\66 ade{from{opacity:0}}.a{animation-name:fade}',
      '@keyframes a{from{opacity:0}}.a{animation-name:a}'
    )
  );

  test(
    'should not rename an escaped keyframes name that is not referenced',
    passthroughCSS('@keyframes \\66 ade{from{opacity:0}}')
  );

  test(
    'should rename a keyframes name defined with a comment before it',
    processCSS(
      '@keyframes /* c */ fade{from{opacity:0}}.a{animation-name:fade}',
      '@keyframes /* c */ a{from{opacity:0}}.a{animation-name:a}'
    )
  );

  test(
    'should not rename a keyframes name in a property that does not take one',
    processCSS(
      '@keyframes fade{from{opacity:0}}.a{animation-name:fade;animation-timing-function:fade}',
      '@keyframes a{from{opacity:0}}.a{animation-name:a;animation-timing-function:fade}'
    )
  );

  test(
    'should not touch a keyframes name that reads as an animation keyword',
    passthroughCSS(
      '@keyframes linear{from{opacity:0}}.a{animation:linear 2s linear}'
    )
  );

  test(
    'should not merge keyframes whose names differ only in case',
    processCSS(
      '@keyframes Fade{from{opacity:0}to{opacity:1}}@keyframes fade{from{opacity:1}to{opacity:0}}.a{animation-name:Fade}.b{animation-name:fade}',
      '@keyframes a{from{opacity:0}to{opacity:1}}@keyframes b{from{opacity:1}to{opacity:0}}.a{animation-name:a}.b{animation-name:b}'
    )
  );

  test(
    'should not rename an animation name that differs in case from the keyframes definition',
    passthroughCSS(
      '@keyframes Fade{from{opacity:0}to{opacity:1}}.a{animation-name:fade}'
    )
  );

  test(
    'should rename keyframes with extra whitespace in at-rule params',
    processCSS(
      '@keyframes  whiteToBlack  {0%{color:#fff}to{color:#000}}.one{animation-name:whiteToBlack}',
      '@keyframes  a  {0%{color:#fff}to{color:#000}}.one{animation-name:a}'
    )
  );

  test(
    'should rename keyframes with non-ASCII names',
    processCSS(
      '@keyframes φade{from{opacity:0}}.a{animation-name:φade}',
      '@keyframes a{from{opacity:0}}.a{animation-name:a}'
    )
  );

  test(
    'should rename keyframes when a comment precedes the name in the at-rule params',
    processCSS(
      '@keyframes /* c */ fade{from{opacity:0}}.a{animation-name:fade}',
      '@keyframes /* c */ a{from{opacity:0}}.a{animation-name:a}'
    )
  );

  test('should not rename a keyframes reference when its definition is in another document', async () => {
    const instance = postcss(plugin);

    const [defined, referenced] = await Promise.all([
      instance.process('@keyframes fade{from{opacity:0}to{opacity:1}}', {
        from: undefined,
      }),
      instance.process('.a{animation-name:fade}', { from: undefined }),
    ]);

    assert.strictEqual(
      defined.css,
      '@keyframes fade{from{opacity:0}to{opacity:1}}'
    );
    assert.strictEqual(referenced.css, '.a{animation-name:fade}');
  });

  test('should not generate same ident when plugin instance is reused', async () => {
    const instance = postcss(plugin);

    const [result1, result2, result3, result4] = await Promise.all([
      instance.process(
        '@keyframes whiteToBlack{0%{color:#fff}to{color:#000}}.one{animation-name:whiteToBlack}',
        { from: undefined }
      ),
      instance.process(
        '@KEYFRAMES whiteToBlack{0%{color:#fff}to{color:#000}}.one{animation-name:whiteToBlack}',
        { from: undefined }
      ),
      instance.process(
        '@keyframes fadeOut{0%{opacity:1}to{opacity:0}}.two{animation-name:fadeOut}',
        { from: undefined }
      ),
      instance.process(
        '@KEYFRAMES fadeOut{0%{opacity:1}to{opacity:0}}.two{animation-name:fadeOut}',
        { from: undefined }
      ),
    ]);
    assert.strictEqual(
      result1.css,
      '@keyframes a{0%{color:#fff}to{color:#000}}.one{animation-name:a}'
    );
    assert.strictEqual(
      result2.css,
      '@KEYFRAMES a{0%{color:#fff}to{color:#000}}.one{animation-name:a}'
    );
    assert.strictEqual(
      result3.css,
      '@keyframes b{0%{opacity:1}to{opacity:0}}.two{animation-name:b}'
    );
    assert.strictEqual(
      result4.css,
      '@KEYFRAMES b{0%{opacity:1}to{opacity:0}}.two{animation-name:b}'
    );
  });
});

describe('Keyframes names that keep their spelling', () => {
  test(
    'are not taken by renaming while an undefined reference spells one, so nothing is renamed',
    passthroughCSS('@keyframes foo{to{top:0}}.x{animation:foo}.y{animation:a}')
  );

  test(
    'are not taken by renaming while a quoted reference spells one, so nothing is renamed',
    passthroughCSS(
      '@keyframes foo{to{top:0}}.x{animation:foo}.y{animation-name:"a"}'
    )
  );

  test(
    'are not taken by renaming while the fallback of a lone var() spells one, so nothing is renamed',
    passthroughCSS(
      '@keyframes foo{to{top:0}}.x{animation:foo}.y{animation:var(--n,a)}'
    )
  );

  test(
    'do not include a name that is itself renamed',
    processCSS(
      '@keyframes foo{to{top:0}}@keyframes a{to{left:0}}.x{animation:foo}.y{animation:a}',
      '@keyframes a{to{top:0}}@keyframes b{to{left:0}}.x{animation:a}.y{animation:b}'
    )
  );

  test(
    'are not taken by renaming while an unreferenced definition has one, so nothing is renamed',
    passthroughCSS(
      '@keyframes long{to{left:9px}}@keyframes a{to{top:0}}.z{animation:long 1s}'
    )
  );

  test(
    'are not taken by renaming while a var() fallback spells one, so nothing is renamed',
    passthroughCSS(
      '@keyframes long{to{left:9px}}@keyframes a{to{top:0}}.z{animation:long 1s;animation-name:var(--x,a)}'
    )
  );

  test(
    'are not taken by renaming while a quoted definition has one, so nothing is renamed',
    passthroughCSS(
      '@keyframes "a"{to{top:0}}@keyframes long{to{left:9px}}.z{animation:long 1s}.y{animation:"a" 1s}'
    )
  );

  test(
    'include a name that is also defined in quotes, because the later definition wins',
    passthroughCSS(
      '@keyframes long{to{left:9px}}@keyframes "long"{to{top:0}}.z{animation:long 1s}'
    )
  );

  test(
    'include a name that a quoted reference spells, because the string is not renamed',
    passthroughCSS(
      '@keyframes long{to{left:9px}}.x{animation:long 1s}.y{animation:"long" 1s}'
    )
  );

  test(
    'include a name that a quoted var() fallback spells, because the string is not renamed',
    passthroughCSS(
      '@keyframes long{to{left:9px}}.x{animation:long 1s}.y{animation-name:var(--x,"long")}'
    )
  );
});

describe('Keyframes names in custom properties', () => {
  test(
    'are not taken by renaming while a custom property spells one, so nothing is renamed',
    passthroughCSS(
      '@keyframes foo{to{top:0}}.x{animation:foo}.y{--x:a;animation:var(--x)}'
    )
  );

  test(
    'are not renamed while a custom property spells them',
    passthroughCSS(
      '@keyframes foo{to{top:0}}.x{animation:foo}.y{--x:foo 1s;animation:var(--x)}'
    )
  );

  test(
    'are not renamed while a custom property quotes them',
    passthroughCSS('@keyframes foo{to{top:0}}.x{animation:foo}.y{--x:"foo"}')
  );
});

test(
  'should not rename a name that a @property initial value spells, which var() may substitute',
  passthroughCSS(
    '@property --x{syntax:"*";inherits:false;initial-value:foo}@keyframes foo{to{top:0}}.x{animation:foo}.y{animation:var(--x)}'
  )
);

describe('Keyframes names in @function', () => {
  test(
    'are not renamed while a result spells them, which a function call may substitute',
    passthroughCSS(
      '@keyframes foo{to{top:0}}.x{animation:foo}@function --f(){result:foo}.y{animation:--f()}'
    )
  );

  test(
    'are not renamed while a result in a nested conditional rule spells them',
    passthroughCSS(
      '@keyframes foo{to{top:0}}.x{animation:foo}@function --f(){@media print{RESULT:foo}}.y{animation:--f()}'
    )
  );

  test(
    'are not renamed while a parameter default spells them',
    passthroughCSS(
      '@keyframes foo{to{top:0}}.x{animation:foo}@function --f(--p:foo){result:var(--p)}.y{animation:--f()}'
    )
  );

  test(
    'are not taken by renaming while a result spells one, so nothing is renamed',
    passthroughCSS(
      '@keyframes foo{to{top:0}}.x{animation:foo}@function --f(){result:a}.y{animation:--f()}'
    )
  );
});

describe('Keyframes names in mixins', () => {
  test(
    'are not renamed while a @mixin parameter default spells them',
    passthroughCSS(
      '@keyframes foo{to{top:0}}.x{animation:foo}@mixin --m(--p:foo){@result{animation:var(--p)}}.y{@apply --m()}'
    )
  );

  test(
    'are not renamed while an @apply argument spells them',
    passthroughCSS(
      '@keyframes foo{to{top:0}}.x{animation:foo}@mixin --m(--p){@result{animation:var(--p)}}.y{@apply --m(foo)}'
    )
  );
});
