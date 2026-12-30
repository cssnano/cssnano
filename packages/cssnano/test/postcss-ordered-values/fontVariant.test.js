import { describe, test } from 'node:test';
import {
  oneStagePlugin,
  processCSSFactory,
} from '../../../../util/testHelpers.js';
import orderedValues from '../../src/plugins/postcss-ordered-values/index.js';

const plugin = oneStagePlugin(orderedValues);

const { processCSS, passthroughCSS } = processCSSFactory(plugin);

describe('font-variant order', () => {
  test(
    'orders keywords and alternate functions in grammar order',
    processCSS(
      'p{font-variant:emoji sub ruby full-width jis78 slashed-zero ordinal stacked-fractions tabular-nums oldstyle-nums annotation(a) historical-forms stylistic(b) small-caps no-contextual common-ligatures}',
      'p{font-variant:common-ligatures no-contextual small-caps stylistic(b) historical-forms annotation(a) oldstyle-nums tabular-nums stacked-fractions ordinal slashed-zero jis78 full-width ruby sub emoji}'
    )
  );

  test(
    'keeps split ligature keywords, which make the value invalid',
    passthroughCSS('p{font-variant:common-ligatures small-caps no-contextual}')
  );

  test(
    'keeps split alternates, which make the value invalid',
    passthroughCSS('p{font-variant:swash(a) sub historical-forms}')
  );

  test(
    'keeps split numeric keywords, which make the value invalid',
    passthroughCSS('p{font-variant:tabular-nums small-caps slashed-zero}')
  );

  test(
    'keeps split East Asian keywords, which make the value invalid',
    passthroughCSS('p{font-variant:jis78 emoji ruby}')
  );

  test(
    'keeps normal after a keyword because normal must stand alone',
    passthroughCSS('p{font-variant:small-caps normal}')
  );

  test(
    'keeps none after a keyword because none must stand alone',
    passthroughCSS('p{font-variant:small-caps none}')
  );

  test(
    'keeps two caps keywords because they exclude each other',
    passthroughCSS('p{font-variant:emoji unicase small-caps}')
  );

  test(
    'keeps a repeated function because it makes the value invalid',
    passthroughCSS('p{font-variant:swash(b) swash(a)}')
  );

  test(
    'keeps a function name without parentheses, which is not that function',
    passthroughCSS('p{font-variant:small-caps stylistic common-ligatures}')
  );

  test(
    'keeps an escaped name with parentheses, which is not a function',
    passthroughCSS('p{font-variant:small-caps swash\\(\\) common-ligatures}')
  );

  test(
    'keeps a keyword before a variable because its value is unknown',
    passthroughCSS('p{font-variant:emoji var(--caps)}')
  );
});
