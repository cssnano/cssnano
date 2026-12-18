import { test } from 'node:test';
import {
  processCSSFactory,
  presetEntryPlugin,
} from '../../../../util/testHelpers.js';

const { passthroughCSS } = processCSSFactory(
  presetEntryPlugin('convertValues')
);

/* Native lowercasing folds U+212A KELVIN SIGN to k, but CSS units fold only
 * ASCII letters, so `\u212AHz` is no unit and browsers ignore the declaration. */
test(
  'keeps a zero whose unit is spelled with a Kelvin sign, because converting it would make the declaration valid',
  passthroughCSS('a{voice-pitch:0\u212AHz}')
);

test(
  'keeps a number whose unit is spelled with a Kelvin sign, because converting it would make the declaration valid',
  passthroughCSS('a{voice-pitch:.001\u212AHz}')
);
