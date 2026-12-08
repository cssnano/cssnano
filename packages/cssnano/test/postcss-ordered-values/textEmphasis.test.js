import { describe, test } from 'node:test';
import {
  oneStagePlugin,
  processCSSFactory,
} from '../../../../util/testHelpers.js';
import orderedValues from '../../src/plugins/postcss-ordered-values/index.js';

const plugin = oneStagePlugin(orderedValues);

const { processCSS, passthroughCSS } = processCSSFactory(plugin);

describe('Text-emphasis order', () => {
  test(
    'should order text-emphasis fill, shape, and color',
    processCSS(
      'h1{text-emphasis:red open dot;text-emphasis:dot #abc filled;text-emphasis:rgb(1 2 3) filled triangle}',
      'h1{text-emphasis:open dot red;text-emphasis:filled dot #abc;text-emphasis:filled triangle rgb(1 2 3)}'
    )
  );

  test(
    'should order text-emphasis with string or none',
    processCSS(
      'h1{text-emphasis:red "x";text-emphasis:#333 none}',
      'h1{text-emphasis:"x" red;text-emphasis:none #333}'
    )
  );

  test(
    'should order text-emphasis with uppercase property and escapes',
    processCSS(
      'h1{TEXT-EMPHASIS:RED \\6F pen dot}',
      'h1{TEXT-EMPHASIS:\\6F pen dot RED}'
    )
  );

  test(
    'should order prefixed -webkit-text-emphasis',
    processCSS(
      'h1{-webkit-text-emphasis:currentColor circle open}',
      'h1{-webkit-text-emphasis:open circle currentColor}'
    )
  );

  test(
    'should order text-emphasis-style and -webkit-text-emphasis-style',
    processCSS(
      'h1{text-emphasis-style:dot filled;-webkit-text-emphasis-style:triangle open}',
      'h1{text-emphasis-style:filled dot;-webkit-text-emphasis-style:open triangle}'
    )
  );

  test(
    'should pass through single-term, var(), invalid, or duplicate text-emphasis declarations',
    passthroughCSS(
      'h1{text-emphasis:inherit;text-emphasis:dot var(--c);text-emphasis:none dot;text-emphasis:"x" dot;text-emphasis:red blue;text-emphasis:dot circle;text-emphasis-style:dot red;text-emphasis-style:none filled}'
    )
  );
});
