import { describe, test } from 'node:test';
import orderedValues from '../../src/plugins/postcss-ordered-values/index.js';
import {
  oneStagePlugin,
  processCSSFactory,
} from '../../../../util/testHelpers.js';

const plugin = oneStagePlugin(orderedValues);

const { processCSS, passthroughCSS } = processCSSFactory(plugin);

describe('Text-decoration order', () => {
  test(
    'orders line, style, color, and thickness while preserving spelling',
    processCSS(
      'a{text-decoration:2px RED DASHED line-through underline}',
      'a{text-decoration:underline line-through DASHED RED 2px}'
    )
  );

  test(
    'orders escaped keywords, percentage thickness, and spec color functions',
    processCSS(
      'a{text-decoration:50% oklch(0.6 0.15 50) wavy \\6F verline}',
      'a{text-decoration:\\6F verline wavy oklch(0.6 0.15 50) 50%}'
    )
  );

  test(
    'orders from-font, auto, zero, and math lengths as thickness',
    processCSS(
      'a{text-decoration:from-font #123 double underline;text-decoration:auto currentColor none;text-decoration:0 red solid;text-decoration:calc(2px + 1em) blue dotted blink line-through overline underline}',
      'a{text-decoration:underline double #123 from-font;text-decoration:none currentColor auto;text-decoration:solid red 0;text-decoration:underline overline line-through blink dotted blue calc(2px + 1em)}'
    )
  );

  test(
    'orders standalone error line keywords with style and color',
    processCSS(
      'a{text-decoration:solid red spelling-error;text-decoration:blue wavy grammar-error}',
      'a{text-decoration:spelling-error solid red;text-decoration:grammar-error wavy blue}'
    )
  );

  test(
    'preserves invalid split line keywords',
    passthroughCSS('a{text-decoration:underline solid overline}')
  );

  test(
    'preserves conflicting standalone and multi-line keywords',
    passthroughCSS(
      'a{text-decoration:none underline;text-decoration:spelling-error grammar-error;text-decoration:none none}'
    )
  );

  test(
    'preserves duplicate, conflicting, or non-length values',
    passthroughCSS(
      'a{text-decoration:underline underline;text-decoration:solid wavy;text-decoration:red blue;text-decoration:2px from-font;text-decoration:2 red solid;text-decoration:sign(1em) red solid;text-decoration:paint(foo) solid underline;text-decoration:red / 2px;text-decoration:solid var(--td);text-decoration:inherit solid}'
    )
  );
});
