import { describe, test } from 'node:test';
import {
  processCSSFactory,
  oneStagePlugin,
} from '../../../../util/testHelpers.js';
import convertValues from '../../src/plugins/postcss-convert-values/index.js';

const { passthroughCSS, processCSS } = processCSSFactory(
  oneStagePlugin(convertValues)
);

describe('An <integer> written with a dot or an exponent is invalid, so it is kept', () => {
  for (const [property, value] of [
    ['z-index', '1.0'],
    ['z-index', '0.0'],
    ['z-index', '1e0'],
    ['order', '-2.0'],
    ['column-count', '2.0'],
    ['orphans', '3.0'],
    ['grid-row', '1.0'],
    ['grid-area', '1.0/2.0'],
    ['counter-reset', 'a 1.0'],
    ['-webkit-line-clamp', '2.0'],
    ['-ms-flex-order', '1.0'],
    ['-webkit-box-ordinal-group', '2.0'],
  ]) {
    test(
      `should keep \`${property}:${value}\`, which is invalid CSS, instead of making it valid`,
      passthroughCSS(`a{${property}:${value}}`)
    );
  }

  test(
    'should keep `z-index:1.5`, which is invalid CSS, instead of rounding it to the valid `2`',
    passthroughCSS('a{z-index:1.5}', { precision: 0 })
  );

  test(
    'should drop the sign of an <integer>, which stays valid',
    processCSS('a{z-index:+1}', 'a{z-index:1}')
  );

  test(
    'should shorten a number in calc(), whose result is rounded to an <integer>',
    processCSS(
      'a{z-index:calc(var(--a) * 2.0)}',
      'a{z-index:calc(var(--a) * 2)}'
    )
  );

  test(
    'should shorten `1.0` where a <number> is allowed',
    processCSS('a{flex-grow:1.0}', 'a{flex-grow:1}')
  );

  test(
    'should shorten a zero in columns, which also takes a length',
    processCSS('a{columns:0.0}', 'a{columns:0}')
  );
});
