import { test } from 'node:test';
import preset from '../../../src/presets/advanced.js';
import { processCSSFactory } from '../../../../../util/testHelpers.js';

const { processCSS } = processCSSFactory(preset());

test(
  'advanced preset ranks a z-index calc() that resolves to a non-integer below a larger z-index',
  processCSS(
    'h1{z-index:calc(5/2)}h2{z-index:2000}',
    'h1{z-index:1}h2{z-index:2}'
  )
);
