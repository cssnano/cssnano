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
