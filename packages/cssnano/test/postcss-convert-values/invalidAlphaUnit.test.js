import { describe, test } from 'node:test';
import {
  processCSSFactory,
  oneStagePlugin,
} from '../../../../util/testHelpers.js';
import convertValues from '../../src/plugins/postcss-convert-values/index.js';

const { passthroughCSS } = processCSSFactory(oneStagePlugin(convertValues));

describe('An alpha value with a unit other than % is invalid, so it is kept', () => {
  test(
    'should keep `opacity:10px`, which is invalid CSS, instead of clamping it to the valid `1`',
    passthroughCSS('a{opacity:10px}')
  );

  test(
    'should keep `opacity:-1em`, which is invalid CSS, instead of clamping it to the valid `0`',
    passthroughCSS('a{opacity:-1em}')
  );

  test(
    'should keep `opacity:0px`, which is invalid CSS, instead of making it the valid `0`',
    passthroughCSS('a{opacity:0px}')
  );

  test(
    'should keep `fill-opacity:5em`, which is invalid CSS, instead of clamping it to the valid `1`',
    passthroughCSS('a{fill-opacity:5em}')
  );

  test(
    'should keep `shape-image-threshold:2deg`, which is invalid CSS, instead of clamping it to the valid `1`',
    passthroughCSS('a{shape-image-threshold:2deg}')
  );
});
