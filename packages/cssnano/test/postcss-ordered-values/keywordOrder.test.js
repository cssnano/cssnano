import { describe, test } from 'node:test';
import {
  oneStagePlugin,
  processCSSFactory,
} from '../../../../util/testHelpers.js';
import orderedValues from '../../src/plugins/postcss-ordered-values/index.js';

const plugin = oneStagePlugin(orderedValues);

const { processCSS, passthroughCSS } = processCSSFactory(plugin);

describe('touch-action order', () => {
  test(
    'orders horizontal panning, vertical panning and zoom',
    processCSS(
      'a{touch-action:pinch-zoom pan-y pan-x}',
      'a{touch-action:pan-x pan-y pinch-zoom}'
    )
  );

  test(
    'orders individual directions while preserving case',
    processCSS(
      'a{touch-action:pan-down PAN-LEFT}',
      'a{touch-action:PAN-LEFT pan-down}'
    )
  );

  test(
    'keeps conflicting directions on the same axis',
    passthroughCSS('a{touch-action:pan-y pan-left pan-right}')
  );

  test(
    'leaves a standalone keyword combined with a direction invalid',
    passthroughCSS('a{touch-action:pan-y none}')
  );

  test(
    'leaves a substituted direction in place',
    passthroughCSS('a{touch-action:pinch-zoom var(--pan)}')
  );
});

describe('text-underline-position order', () => {
  test(
    'places the underline position before the side',
    processCSS(
      'a{text-underline-position:right under}',
      'a{text-underline-position:under right}'
    )
  );

  test(
    'places the font position before the side',
    processCSS(
      'a{text-underline-position:left from-font}',
      'a{text-underline-position:from-font left}'
    )
  );

  test(
    'keeps conflicting sides in place',
    passthroughCSS('a{text-underline-position:right left under}')
  );

  test(
    'keeps conflicting positions in place',
    passthroughCSS('a{text-underline-position:left under from-font}')
  );
});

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

describe('text-decoration-line order', () => {
  test(
    'orders multiple line keywords while preserving case',
    processCSS(
      'p{text-decoration-line:blink line-through OVERLINE underline}',
      'p{text-decoration-line:underline OVERLINE line-through blink}'
    )
  );

  test(
    'preserves standalone, duplicate, and substituted values',
    passthroughCSS(
      'p{text-decoration-line:none underline;text-decoration-line:spelling-error underline;text-decoration-line:underline underline;text-decoration-line:overline var(--tdl)}'
    )
  );
});

describe('clip-path order', () => {
  test(
    'places the basic shape before the geometry box',
    processCSS(
      'a{clip-path:border-box inset(1px)}',
      'a{clip-path:inset(1px) border-box}'
    )
  );

  test(
    'orders the prefixed property',
    processCSS(
      'a{-webkit-clip-path:padding-box polygon(0 0,1px 0,0 1px)}',
      'a{-webkit-clip-path:polygon(0 0,1px 0,0 1px) padding-box}'
    )
  );

  test(
    'matches an uppercase function name and keeps its spelling',
    processCSS(
      'a{clip-path:border-box CIRCLE(1px)}',
      'a{clip-path:CIRCLE(1px) border-box}'
    )
  );

  test(
    'matches an escaped function name and keeps its spelling',
    processCSS(
      'a{clip-path:border-box \\63 ircle(1px)}',
      'a{clip-path:\\63 ircle(1px) border-box}'
    )
  );

  test(
    'orders a circle without arguments, which is valid',
    processCSS(
      'a{clip-path:border-box circle()}',
      'a{clip-path:circle() border-box}'
    )
  );

  test(
    'keeps a box before a variable because its value is unknown',
    passthroughCSS('a{clip-path:border-box var(--shape)}')
  );

  test(
    'keeps a clip source before a box because a clip source takes no box',
    passthroughCSS('a{clip-path:url(#clip) border-box}')
  );
});

describe('shape-outside order', () => {
  test(
    'places the basic shape before the shape box',
    processCSS(
      'a{shape-outside:margin-box ellipse(1px 2px)}',
      'a{shape-outside:ellipse(1px 2px) margin-box}'
    )
  );

  test(
    'keeps fill-box in place because it is not a shape box',
    passthroughCSS('a{shape-outside:fill-box circle(1px)}')
  );
});

describe('font-variant-alternates order', () => {
  test(
    'orders the alternates in grammar order',
    processCSS(
      'p{font-variant-alternates:swash(a) historical-forms stylistic(b)}',
      'p{font-variant-alternates:stylistic(b) historical-forms swash(a)}'
    )
  );

  test(
    'keeps a function name without parentheses, which is not that function',
    passthroughCSS('p{font-variant-alternates:swash(a) stylistic}')
  );

  test(
    'keeps duplicate functions in place because they make the value invalid',
    passthroughCSS('p{font-variant-alternates:swash(a) swash(b)}')
  );
});

describe('font-variant order', () => {
  test(
    'orders font-variant keywords and alternate functions in grammar order',
    processCSS(
      'p{font-variant:emoji sub ruby full-width jis78 slashed-zero ordinal stacked-fractions tabular-nums oldstyle-nums annotation(a) historical-forms stylistic(b) small-caps no-contextual common-ligatures}',
      'p{font-variant:common-ligatures no-contextual small-caps stylistic(b) historical-forms annotation(a) oldstyle-nums tabular-nums stacked-fractions ordinal slashed-zero jis78 full-width ruby sub emoji}'
    )
  );

  test(
    'keeps normal, none, duplicate slots, and var() in place',
    passthroughCSS(
      'p{font-variant:normal small-caps;font-variant:none small-caps;font-variant:small-caps unicase;font-variant:emoji unicode;font-variant:swash(a) swash(b);font-variant:small-caps var(--fv)}'
    )
  );
});

describe('contain order', () => {
  test(
    'orders size, layout, style, and paint in grammar order',
    processCSS(
      'a{contain:paint style layout inline-size;CONTAIN:PAINT \\73ize}',
      'a{contain:inline-size layout style paint;CONTAIN:\\73ize PAINT}'
    )
  );

  test(
    'keeps standalone, conflicting, duplicate, and substituted values in place',
    passthroughCSS(
      'a{contain:none layout;contain:strict paint;contain:content size;contain:size inline-size;contain:paint paint;contain:paint var(--contain)}'
    )
  );
});

describe('text-wrap order', () => {
  test(
    'places the wrap mode before the wrap style',
    processCSS(
      'p{text-wrap:balance wrap;text-wrap:stable nowrap}',
      'p{text-wrap:wrap balance;text-wrap:nowrap stable}'
    )
  );

  test(
    'keeps conflicting modes, conflicting styles, and var() in place',
    passthroughCSS(
      'p{text-wrap:nowrap wrap;text-wrap:balance pretty;text-wrap:balance var(--tw)}'
    )
  );
});
