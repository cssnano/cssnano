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
      'h1{text-emphasis:red open dot;text-emphasis:#abc dot filled;text-emphasis:rgb(1 2 3) filled triangle}',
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
    'should order text-emphasis with spec-defined color functions',
    processCSS(
      'h1{text-emphasis:oklch(0.6 0.15 50) filled dot;text-emphasis:color-mix(in srgb, red, blue) open triangle;text-emphasis:contrast-color(navy) circle}',
      'h1{text-emphasis:filled dot oklch(0.6 0.15 50);text-emphasis:open triangle color-mix(in srgb, red, blue);text-emphasis:circle contrast-color(navy)}'
    )
  );

  test(
    'should pass through single-term and CSS-wide text-emphasis declarations',
    passthroughCSS('h1{text-emphasis:inherit;text-emphasis:dot}')
  );

  test(
    'should abort ordering when var() is detected in text-emphasis',
    passthroughCSS('h1{text-emphasis:dot var(--c)}')
  );

  test(
    'should pass through invalid text-emphasis keyword or string combinations',
    passthroughCSS(
      'h1{text-emphasis:none dot;text-emphasis:"x" dot;text-emphasis-style:dot red;text-emphasis-style:none filled}'
    )
  );

  test(
    'should pass through duplicate text-emphasis components',
    passthroughCSS('h1{text-emphasis:red blue;text-emphasis:dot circle}')
  );

  test(
    'should pass through text-emphasis with a slash',
    passthroughCSS('h1{text-emphasis:open / red}')
  );

  test(
    'should pass through text-emphasis with an unknown function, since it is not a color',
    passthroughCSS('h1{text-emphasis:paint(foo) open dot}')
  );

  test(
    'should pass through text-emphasis with a vendor color keyword, since it is not a color',
    passthroughCSS('h1{text-emphasis:-webkit-focus-ring-color open}')
  );

  test(
    'should pass through text-emphasis with an unknown identifier, since it is not a color',
    passthroughCSS('h1{text-emphasis:foo open}')
  );

  test(
    'should order text-emphasis with currentcolor and a system color',
    processCSS(
      'h1{text-emphasis:currentcolor open;text-emphasis:canvastext dot}',
      'h1{text-emphasis:open currentcolor;text-emphasis:dot canvastext}'
    )
  );
});

describe('Split text-emphasis components', () => {
  test(
    'leaves the fill and shape split by a color in place because the value is invalid',
    passthroughCSS(
      'h1{text-emphasis:filled red dot;text-emphasis:dot red open}'
    )
  );
});
