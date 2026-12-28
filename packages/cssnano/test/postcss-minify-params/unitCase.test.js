import { describe, test } from 'node:test';
import {
  processCSSFactory,
  oneStagePlugin,
} from '../../../../util/testHelpers.js';
import minifyParams from '../../src/plugins/postcss-minify-params/index.js';

const { processCSS, passthroughCSS } = processCSSFactory(
  oneStagePlugin(minifyParams)
);

describe('Lowercase @media units', () => {
  test(
    'should lowercase the unit of a feature value',
    processCSS(
      '@media (min-width:100PX){h1{color:red}}',
      '@media(min-width:100px){h1{color:red}}'
    )
  );

  test(
    'should lowercase units on both sides of a range',
    processCSS(
      '@media (100PX<=width<=200EM){h1{color:red}}',
      '@media(100px<=width<=200em){h1{color:red}}'
    )
  );

  test(
    'should lowercase a unit inside a math function in a feature',
    processCSS(
      '@media (min-width:calc(100PX + 1EM)){h1{color:red}}',
      '@media(min-width:calc(100px + 1em)){h1{color:red}}'
    )
  );

  test(
    'should lowercase the exponent with the unit',
    processCSS(
      '@media (min-width:1E3PX){h1{color:red}}',
      '@media(min-width:1e3px){h1{color:red}}'
    )
  );

  test(
    'should lowercase the feature names of a nested condition',
    processCSS(
      '@media ((MIN-WIDTH:10PX) or (MAX-WIDTH:5PX)){h1{color:red}}',
      '@media((min-width:10px) or (max-width:5px)){h1{color:red}}'
    )
  );

  test(
    'should drop a redundant feature whose uppercase unit would also be edited',
    processCSS(
      '@media (min-width:10PX) and (min-width:100PX){h1{color:red}}',
      '@media(min-width:100px){h1{color:red}}'
    )
  );

  test(
    'should keep an unknown unit, whose meaning is not known',
    passthroughCSS('@media(min-width:10Rpx){h1{color:red}}')
  );

  test(
    'should keep an escaped unit, which is not respelled',
    passthroughCSS('@media(min-width:10\\50 X){h1{color:red}}')
  );
});
