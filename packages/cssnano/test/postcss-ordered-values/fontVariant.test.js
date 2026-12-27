import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import postcss from 'postcss';
import {
  oneStagePlugin,
  processCSSFactory,
} from '../../../../util/testHelpers.js';
import orderedValues from '../../src/plugins/postcss-ordered-values/index.js';

const plugin = oneStagePlugin(orderedValues);

const { processCSS, passthroughCSS } = processCSSFactory(plugin);

describe('font-variant-alternates order', () => {
  test(
    'should order font-variant-alternates values in grammar order',
    processCSS(
      'h1{font-variant-alternates:annotation(circled) ornaments(star) swash(fancy) character-variant(cv01, cv02) styleset(ss01, ss02) historical-forms stylistic(salt-1)}',
      'h1{font-variant-alternates:stylistic(salt-1) historical-forms styleset(ss01, ss02) character-variant(cv01, cv02) swash(fancy) ornaments(star) annotation(circled)}'
    )
  );

  test(
    'should order font-variant-alternates (uppercase and CSS escaped keywords)',
    processCSS(
      'h1{FONT-VARIANT-ALTERNATES:SWASH(Fancy) \\68 istorical-forms}',
      'h1{FONT-VARIANT-ALTERNATES:\\68 istorical-forms SWASH(Fancy)}'
    )
  );

  test(
    'should preserve already canonical font-variant-alternates values',
    processCSS(
      'h1{font-variant-alternates:stylistic(a) historical-forms annotation(b)}',
      'h1{font-variant-alternates:stylistic(a) historical-forms annotation(b)}'
    )
  );

  test(
    'should pass through single-term, normal, unknown, duplicate, or var() values',
    passthroughCSS(
      'h1{font-variant-alternates:normal;font-variant-alternates:historical-forms;font-variant-alternates:normal historical-forms;font-variant-alternates:stylistic(a) stylistic(b);font-variant-alternates:foo(a) historical-forms;font-variant-alternates:historical-forms unknown;font-variant-alternates:historical-forms var(--alt)}'
    )
  );

  test(
    'should pass through important comments (font-variant-alternates)',
    passthroughCSS(
      'h1{font-variant-alternates:annotation(a) /*!wow*/ historical-forms}'
    )
  );
});

describe('font-variant order', () => {
  test(
    'should order font-variant values across all grammar groups',
    processCSS(
      'h1{font-variant:emoji sub ruby full-width jis78 slashed-zero ordinal stacked-fractions tabular-nums oldstyle-nums annotation(a) ornaments(b) swash(c) character-variant(d) styleset(e) historical-forms stylistic(f) small-caps no-contextual historical-ligatures no-discretionary-ligatures common-ligatures}',
      'h1{font-variant:common-ligatures no-discretionary-ligatures historical-ligatures no-contextual small-caps stylistic(f) historical-forms styleset(e) character-variant(d) swash(c) ornaments(b) annotation(a) oldstyle-nums tabular-nums stacked-fractions ordinal slashed-zero jis78 full-width ruby sub emoji}'
    )
  );

  test(
    'should order vendor-prefixed -webkit-font-variant',
    processCSS(
      'h1{-webkit-font-variant:unicase common-ligatures}',
      'h1{-webkit-font-variant:common-ligatures unicase}'
    )
  );

  test(
    'should pass through invalid mixes, duplicates, normal/none, single terms, or var()',
    passthroughCSS(
      'h1{font-variant:normal;font-variant:none;font-variant:small-caps;font-variant:normal small-caps;font-variant:none historical-forms;font-variant:small-caps unicase;font-variant:lining-nums oldstyle-nums;font-variant:emoji unicode;font-variant:unknown small-caps;font-variant:small-caps var(--fv)}'
    )
  );

  test(
    'should pass through important comments (font-variant)',
    passthroughCSS('h1{font-variant:emoji /*!wow*/ small-caps}')
  );

  test('does not reuse stale raw values after a mutation', async () => {
    const mutate = {
      postcssPlugin: 'mutate-value',
      OnceExit(root) {
        root.walkDecls('font-variant', (decl) => {
          decl.value = 'emoji small-caps';
        });
      },
    };
    const result = await postcss([mutate, plugin()]).process(
      'a{font-variant:small-caps emoji}',
      { from: undefined }
    );
    assert.strictEqual(result.css, 'a{font-variant:small-caps emoji}');
  });
});
