import { test } from 'node:test';
import preset from '../../../src/presets/default.js';
import { processCSSFactory } from '../../../../../util/testHelpers.js';

const { passthroughCSS } = processCSSFactory(preset());

test(
  'should keep an empty quoted font-family declaration in the default preset rather than dropping the rule',
  passthroughCSS('h1{font-family:""}')
);

test(
  'should keep an empty quoted font-family in the font shorthand in the default preset',
  passthroughCSS('h1{font:16px ""}')
);
