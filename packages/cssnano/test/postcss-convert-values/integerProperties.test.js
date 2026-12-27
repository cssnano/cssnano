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
    ['columns', '2.0'],
    ['grid-template-columns', 'repeat(2.0,1fr)'],
    ['animation-timing-function', 'steps(2.0)'],
    ['grid-row', '1.0'],
    ['grid-area', '1.0/2.0'],
    ['counter-reset', 'a 1.0'],
    ['-webkit-line-clamp', '2.0'],
    ['-ms-flex-order', '1.0'],
    ['-webkit-box-ordinal-group', '2.0'],
    ['-ms-grid-column-span', '2.0'],
    ['-ms-grid-row-span', '2.0'],
    ['z-index', 'var(--a,1.0)'],
    ['z-index', 'env(a,1.0)'],
    ['z-index', 'if(media(print):1.0;else:2.0)'],
    ['z-index', 'var(--a,var(--b,1.0))'],
    ['animation-timing-function', 'steps(var(--a,2.0))'],
    ['math-depth', 'add(1.0)'],
    ['initial-letter', '1.5 2.0'],
  ]) {
    test(
      `should keep \`${property}:${value}\`, which is invalid CSS, instead of making it valid`,
      passthroughCSS(`a{${property}:${value}}`)
    );
  }

  for (const [name, descriptor] of [
    ['@counter-style a', 'system:fixed 1.0'],
    ['@counter-style a', 'range:1.0 5.0'],
    ['@counter-style a', 'pad:3.0 "0"'],
    ['@counter-style a', 'additive-symbols:1.0 "a"'],
    ['@font-palette-values --a', 'base-palette:1.0'],
    ['@font-palette-values --a', 'override-colors:1.0 red'],
  ]) {
    test(
      `should keep the descriptor \`${descriptor}\`, which is invalid CSS, instead of making it valid`,
      passthroughCSS(`${name}{${descriptor}}`)
    );
  }

  test(
    'should keep an <integer> that follows a nested function',
    passthroughCSS('a{grid-area:calc(1)/2.0}')
  );

  test(
    'should shorten a number in a var() fallback inside calc(), whose result is rounded to an <integer>',
    processCSS(
      'a{z-index:calc(1 * var(--a,2.0))}',
      'a{z-index:calc(1 * var(--a,2))}'
    )
  );

  test(
    'should shorten a number in a var() fallback where a <number> is allowed',
    processCSS('a{flex-grow:var(--a,1.0)}', 'a{flex-grow:var(--a,1)}')
  );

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
    'should shorten a number nested in repeat(), where a track may be zero',
    processCSS(
      'a{grid-template-columns:repeat(2,minmax(0.0,1fr))}',
      'a{grid-template-columns:repeat(2,minmax(0,1fr))}'
    )
  );

  test(
    'should shorten a number in initial-letter that stays a non-integer',
    processCSS('a{initial-letter:1.50 2}', 'a{initial-letter:1.5 2}')
  );

  test(
    'should keep `1.0` as the initial-value of an <integer> @property, which is invalid CSS, instead of making it valid',
    passthroughCSS(
      '@property --a{syntax:"<integer>";inherits:false;initial-value:1.0}',
      { transformCustomProperties: true }
    )
  );

  test(
    'should keep `1.5` as the initial-value of an <integer> @property, which is invalid CSS, instead of rounding it to the valid `2`',
    passthroughCSS(
      '@property --a{syntax:"<integer>";inherits:false;initial-value:1.5}',
      { precision: 0, transformCustomProperties: true }
    )
  );

  test(
    'should shorten an @property initial-value that stays a non-integer',
    processCSS(
      '@property --a{syntax:"<number>";inherits:false;initial-value:0.50}',
      '@property --a{syntax:"<number>";inherits:false;initial-value:.5}',
      { transformCustomProperties: true }
    )
  );
});
