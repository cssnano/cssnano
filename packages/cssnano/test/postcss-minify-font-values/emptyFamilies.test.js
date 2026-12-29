import { describe, test } from 'node:test';
import {
  oneStagePlugin,
  processCSSFactory,
} from '../../../../util/testHelpers.js';
import minifyFontValues from '../../src/plugins/postcss-minify-font-values/index.js';

const { passthroughCSS } = processCSSFactory(oneStagePlugin(minifyFontValues));

/* A browser ignores a list with an empty family, so it cannot be repaired. */
describe('font family lists with an empty family', () => {
  for (const [kind, value] of [
    ['a leading comma', ',a'],
    ['a trailing comma', 'a,'],
    ['a doubled comma', 'a,,b'],
    ['a comma before only a comment', 'a, /*!c*/'],
  ]) {
    test(
      `keeps font-family with ${kind}`,
      passthroughCSS(`h1{font-family:${value}}`)
    );
  }

  test('keeps font with a trailing comma', passthroughCSS('h1{font:12px a,}'));
});
