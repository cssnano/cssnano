import nodepath from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, test } from 'node:test';
import {
  processCSSFactory,
  withTargets,
  oneStagePlugin,
} from '../../../../util/testHelpers.js';
import convertValues from '../../src/plugins/postcss-convert-values/index.js';

const plugin = oneStagePlugin(convertValues);

const testDir = nodepath.dirname(fileURLToPath(import.meta.url));
const { join } = nodepath;
const { passthroughCSS, processCSS } = processCSSFactory(plugin);

describe('Flex properties and unitless zeroes', () => {
  test('should not mangle flex basis', passthroughCSS('h1{flex-basis:0%}'));

  test('should not mangle flex basis (2)', passthroughCSS('h1{FLEX-BASIC:0%}'));

  test(
    'should retain IE flex-order declaration and not convert unitless zero',
    passthroughCSS('a{-ms-flex-order:5;-ms-flex-order:0px}')
  );

  test(
    'should not mangle -webkit-flex-basis',
    passthroughCSS('h1{-webkit-flex-basis:0%}')
  );

  test(
    'should not mangle -moz-flex-basis',
    passthroughCSS('h1{-moz-flex-basis:0%}')
  );

  test('should not mangle -moz-flex', passthroughCSS('h1{-moz-flex:1 1 0%}'));

  test(
    'should not mangle -ms-flex-preferred-size',
    passthroughCSS('h1{-ms-flex-preferred-size:0%}')
  );

  test(
    'should not mangle values without units',
    passthroughCSS('h1{z-index:5}')
  );

  test(
    'should convert dimensions in flex-basis when non-zero',
    processCSS('h1{flex-basis:192px}', 'h1{flex-basis:2in}')
  );

  test(
    'should format numbers in flex-grow and flex-shrink',
    processCSS(
      'h1{flex-grow:1.0;flex-shrink:2.0}',
      'h1{flex-grow:1;flex-shrink:2}'
    )
  );

  test(
    'should optimize flex shorthand numbers and percentages while preserving zero units',
    processCSS(
      'h1{flex:1.0 1.0 100.00%;h2{flex:1 1 0px};h3{flex:1 1 0%}}',
      'h1{flex:1 1 100%;h2{flex:1 1 0px};h3{flex:1 1 0%}}'
    )
  );

  test(
    'should preserve 0px in flex-basis',
    passthroughCSS('h1{flex-basis:0px}')
  );
});

describe('Percentage sizes with an indefinite containing block', () => {
  test(
    'keeps percentage sizes that can resolve to auto during layout',
    passthroughCSS(
      'a{width:0%;height:0%;inline-size:0%;block-size:0%}',
      withTargets('last 1 chrome version')
    )
  );

  test(
    'keeps percentage limits that can leave the size unconstrained',
    passthroughCSS(
      'a{max-width:0%;max-height:0%;max-inline-size:0%;max-block-size:0%}',
      withTargets('last 1 chrome version')
    )
  );
});

describe('Height, min-width, and Browserslist zero-percentage', () => {
  test(
    'should strip trailing zeroes from percentage heights',
    processCSS('h1{height:12.500%}', 'h1{height:12.5%}')
  );

  test(
    'should not strip the percentage from 0 in max-height, height, and min-width props',
    passthroughCSS('h1{height:0%;max-height:0%;min-width:0%}')
  );

  test(
    'should not strip the percentage from 0 in max-height, height, and min-width props based on Browserslist config [legacy] env',
    passthroughCSS('h1{height:0%;max-height:0%;min-width:0%}', {
      ...withTargets(undefined, { env: 'legacy' }),
      from: join(testDir, 'browserslist/example.css'),
    })
  );

  test(
    'should not strip the percentage from 0 in max-height, height, and min-width props based on Browserslist config [legacy] env using webpack file path',
    passthroughCSS('h1{height:0%;max-height:0%;min-width:0%}', {
      ...withTargets(undefined, { env: 'legacy' }),
      file: join(testDir, 'browserslist/example.css'),
    })
  );

  test(
    'should not strip the percentage from 0 in max-height, height, and min-width props based on Browserslist config [legacy] env using custom path',
    passthroughCSS('h1{height:0%;max-height:0%;min-width:0%}', {
      ...withTargets(undefined, { env: 'legacy' }),
      from: join(join(testDir, 'browserslist'), 'input.css'),
    })
  );

  test(
    'should not strip the percentage from 0 in max-height, height, and min-width props for IE 11 target',
    passthroughCSS(
      'h1{height:0%;max-height:0%;min-width:0%}',
      withTargets('ie 11')
    )
  );

  test(
    'should strip the percentage only from min-width in the modern Browserslist env',
    processCSS(
      'h1{height:0%;max-height:0%;min-width:0%}',
      'h1{height:0%;max-height:0%;min-width:0}',
      {
        ...withTargets(undefined, { env: 'modern' }),
        from: join(testDir, 'browserslist/example.css'),
      }
    )
  );

  test(
    'should strip the percentage only from min-width in the modern Browserslist env using webpack file path',
    processCSS(
      'h1{height:0%;max-height:0%;min-width:0%}',
      'h1{height:0%;max-height:0%;min-width:0}',
      {
        ...withTargets(undefined, { env: 'modern' }),
        file: join(testDir, 'browserslist/example.css'),
      }
    )
  );

  test(
    'should strip the percentage only from min-width in the modern Browserslist env using custom path',
    processCSS(
      'h1{height:0%;max-height:0%;min-width:0%}',
      'h1{height:0%;max-height:0%;min-width:0}',
      {
        ...withTargets(undefined, { env: 'modern' }),
        from: join(join(testDir, 'browserslist'), 'input.css'),
      }
    )
  );

  test('should cache browserslist determination across multiple process calls', async () => {
    const instance = plugin(withTargets('ie 11'));
    const { processCSS: run } = processCSSFactory([instance]);
    await run(
      'h1{height:0%;max-height:0%;min-width:0%}',
      'h1{height:0%;max-height:0%;min-width:0%}'
    )();
    await run(
      'h2{height:0%;max-height:0%;min-width:0%}',
      'h2{height:0%;max-height:0%;min-width:0%}'
    )();
  });

  test(
    'should strip the unit from 0 in max-height & height props',
    processCSS('h1{height:0em;max-height:0em}', 'h1{height:0;max-height:0}')
  );

  test(
    'should strip the unit from 0 in max-height & height props (2)',
    processCSS('h1{height:0em;MAX-HEIGHT:0em}', 'h1{height:0;MAX-HEIGHT:0}')
  );

  test(
    'should strip unit from zero length even when comments contain percentage',
    processCSS(
      'h1{height:0px /* 100% */};h2{max-height:0px /* 50% */}',
      'h1{height:0 /* 100% */};h2{max-height:0 /* 50% */}'
    )
  );
});

// A modern target, so the IE rule does not hide a failure.
const modern = withTargets('last 1 chrome version');

describe('Zero percentages in grid tracks, insets and logical sizes', () => {
  test(
    'keeps 0% in grid track lists, since it can size the container as auto',
    passthroughCSS(
      'a{grid-template-rows:0% 1fr;grid-template-columns:0% 1fr;grid-auto-rows:0%;grid-auto-columns:0%}',
      modern
    )
  );

  test(
    'keeps 0% in the grid and grid-template shorthands, which set track sizes',
    passthroughCSS('a{grid:0%/0% 1fr;grid-template:0% 1fr/0%}', modern)
  );

  test(
    'keeps 0% inside minmax(), fit-content() and repeat() tracks, which can size the container',
    passthroughCSS(
      'a{grid-template-rows:minmax(0%,30px) fit-content(0%) repeat(2,0%)}',
      modern
    )
  );

  test(
    'keeps 0% in the -ms- grid track lists, since it can size the container as auto',
    passthroughCSS('a{-ms-grid-rows:0%;-ms-grid-columns:0% 1fr}', modern)
  );

  test(
    'keeps 0% in the old Firefox spellings of the logical insets, since it can behave as auto',
    passthroughCSS(
      'a{offset-block-start:0%;offset-block-end:0%;offset-inline-start:0%;offset-inline-end:0%;-moz-offset-start:0%;-moz-offset-end:0%}',
      modern
    )
  );

  test(
    'keeps 0% in physical insets, since a relative box can treat it as auto',
    passthroughCSS('a{top:0%;right:0%;bottom:0%;left:0%}', modern)
  );

  test(
    'keeps 0% in logical insets and inset shorthands, since it can behave as auto',
    passthroughCSS(
      'a{inset:0%;inset-block:0%;inset-inline:0%;inset-block-start:0%;inset-block-end:0%;inset-inline-start:0%;inset-inline-end:0%}',
      modern
    )
  );

  test(
    'keeps 0% in the inset-top, -right, -bottom and -left aliases, since they can behave as auto like the physical insets',
    passthroughCSS(
      'a{inset-top:0%;inset-right:0%;inset-bottom:0%;inset-left:0%}',
      modern
    )
  );

  test(
    'keeps 0% in the -webkit- logical sizes, since it can behave as auto or none',
    passthroughCSS(
      'a{-webkit-logical-width:0%;-webkit-logical-height:0%;-webkit-max-logical-width:0%;-webkit-max-logical-height:0%}',
      modern
    )
  );
});

describe('Zero percentages where 0 is a number', () => {
  test(
    'keeps 0% in border images outside @keyframes, since 0 is a number that does not interpolate with a percentage',
    passthroughCSS(
      'a{border-image:url(a.png) 0%/0%;border-image-width:0%;border-image-slice:0%}',
      modern
    )
  );

  test(
    'keeps 0% in mask borders, since 0 is a number that does not interpolate with a percentage',
    passthroughCSS(
      'a{-webkit-mask-box-image:url(a.png) 0%;-webkit-mask-box-image-width:0%;-webkit-mask-box-image-slice:0%;mask-border:url(a.png) 0%;mask-border-width:0%;mask-border-slice:0%}',
      modern
    )
  );
});

describe('Zero percentages that resolve against zero', () => {
  test(
    'shortens 0% in min-height, margins, padding and gaps',
    processCSS(
      'a{min-height:0%;min-block-size:0%;min-inline-size:0%;margin:0%;padding:0%;gap:0%}',
      'a{min-height:0;min-block-size:0;min-inline-size:0;margin:0;padding:0;gap:0}',
      modern
    )
  );

  test(
    'shortens 0px to 0 in properties that keep 0%, but not where a number is another type',
    processCSS(
      'a{grid-template-rows:0px 1fr;top:0px;inset:0px;-webkit-logical-width:0px;border-image-width:0px;mask-border-width:0px}',
      'a{grid-template-rows:0 1fr;top:0;inset:0;-webkit-logical-width:0;border-image-width:0px;mask-border-width:0px}',
      modern
    )
  );
});
