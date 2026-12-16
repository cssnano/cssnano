import { describe, test } from 'node:test';
import {
  oneStagePlugin,
  processCSSFactory,
} from '../../../../util/testHelpers.js';
import orderedValues from '../../src/plugins/postcss-ordered-values/index.js';

const plugin = oneStagePlugin(orderedValues);

const { processCSS, passthroughCSS } = processCSSFactory(plugin);

describe('font-synthesis order', () => {
  test(
    'should order font-synthesis keywords',
    processCSS(
      'h1{font-synthesis:position small-caps style weight;font-synthesis:small-caps weight}',
      'h1{font-synthesis:weight style small-caps position;font-synthesis:weight small-caps}'
    )
  );

  test(
    'should order escaped and uppercase font-synthesis keywords',
    processCSS(
      'h1{FONT-SYNTHESIS:POSITION \\77 eight}',
      'h1{FONT-SYNTHESIS:\\77 eight POSITION}'
    )
  );

  test(
    'should pass through single-term none in font-synthesis',
    passthroughCSS('h1{font-synthesis:none}')
  );

  test(
    'should pass through font-synthesis combining none with a keyword',
    passthroughCSS('h1{font-synthesis:none weight}')
  );

  test(
    'should pass through duplicate font-synthesis keywords',
    passthroughCSS('h1{font-synthesis:weight weight}')
  );

  test(
    'should pass through unknown font-synthesis keywords',
    passthroughCSS('h1{font-synthesis:weight unknown}')
  );

  test(
    'should abort ordering when var() is detected in font-synthesis',
    passthroughCSS('h1{font-synthesis:weight var(--fs)}')
  );
});

describe('font-variant-east-asian order', () => {
  test(
    'orders the variant, width and ruby while preserving spelling',
    processCSS(
      'p{font-variant-east-asian:ruby full-width JIS04}',
      'p{font-variant-east-asian:JIS04 full-width ruby}'
    )
  );

  test(
    'leaves conflicting regional variants in place',
    passthroughCSS('p{font-variant-east-asian:ruby traditional simplified}')
  );

  test(
    'leaves conflicting widths in place',
    passthroughCSS(
      'p{font-variant-east-asian:ruby proportional-width full-width}'
    )
  );
});

describe('font-variant-ligatures order', () => {
  test(
    'orders enabled and disabled features by ligature group',
    processCSS(
      'p{font-variant-ligatures:no-contextual historical-ligatures no-discretionary-ligatures common-ligatures}',
      'p{font-variant-ligatures:common-ligatures no-discretionary-ligatures historical-ligatures no-contextual}'
    )
  );

  test(
    'leaves conflicting settings for the same feature in place',
    passthroughCSS(
      'p{font-variant-ligatures:contextual no-common-ligatures common-ligatures}'
    )
  );

  test(
    'does not move a feature past a variable',
    passthroughCSS(
      'p{font-variant-ligatures:contextual var(--features) common-ligatures}'
    )
  );
});

describe('font-variant-numeric order', () => {
  test(
    'orders one keyword from each of the five groups into grammar order',
    processCSS(
      'p{font-variant-numeric:slashed-zero ordinal stacked-fractions tabular-nums oldstyle-nums}',
      'p{font-variant-numeric:oldstyle-nums tabular-nums stacked-fractions ordinal slashed-zero}'
    )
  );

  test(
    'leaves lining-nums oldstyle-nums in place because two figure keywords make the value invalid',
    passthroughCSS('p{font-variant-numeric:lining-nums oldstyle-nums}')
  );
});
