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
    'should pass through invalid, duplicate, or var() font-synthesis declarations',
    passthroughCSS(
      'h1{font-synthesis:none;font-synthesis:none weight;font-synthesis:weight weight;font-synthesis:weight unknown;font-synthesis:weight var(--fs)}'
    )
  );
});

describe('hanging-punctuation order', () => {
  test(
    'should order hanging-punctuation keywords',
    processCSS(
      'h1{hanging-punctuation:last allow-end first;hanging-punctuation:force-end first}',
      'h1{hanging-punctuation:first allow-end last;hanging-punctuation:first force-end}'
    )
  );

  test(
    'should pass through conflicting, invalid, or duplicate hanging-punctuation declarations',
    passthroughCSS(
      'h1{hanging-punctuation:none;hanging-punctuation:none first;hanging-punctuation:force-end allow-end;hanging-punctuation:first first;hanging-punctuation:first unknown}'
    )
  );
});
