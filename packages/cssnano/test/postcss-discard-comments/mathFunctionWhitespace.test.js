import { describe, test } from 'node:test';

import {
  processCSSFactory,
  oneStagePlugin,
} from '../../../../util/testHelpers.js';

import discardComments from '../../src/plugins/postcss-discard-comments/index.js';

const plugin = oneStagePlugin(discardComments);

const { passthroughCSS, processCSS } = processCSSFactory(plugin);

describe('Whitespace normalization inside function arguments with comments', () => {
  test(
    'should preserve operator spacing around addition in calc() when preceded by a comment',
    processCSS('a{width:calc(10px /*c*/ + 20px)}', 'a{width:calc(10px + 20px)}')
  );

  test(
    'should preserve operator spacing around addition in calc() when followed by a comment',
    processCSS('a{width:calc(10px + /*c*/ 20px)}', 'a{width:calc(10px + 20px)}')
  );

  test(
    'should preserve operator spacing around addition in calc() when surrounded by comments',
    processCSS(
      'a{width:calc(10px /*c1*/ + /*c2*/ 20px)}',
      'a{width:calc(10px + 20px)}'
    )
  );

  test(
    'should keep addition in calc() invalid when only comments surround the operator',
    processCSS(
      'a{width:calc(10px/*c1*/+/*c2*/20px)}',
      'a{width:calc(10px+/**/20px)}'
    )
  );

  test(
    'should preserve operator spacing around subtraction in calc() when preceded by a comment',
    processCSS('a{width:calc(100% /*c*/ - 20px)}', 'a{width:calc(100% - 20px)}')
  );

  test(
    'should keep subtraction in calc() invalid when only comments surround the operator',
    processCSS(
      'a{width:calc(100%/*c1*/-/*c2*/20px)}',
      'a{width:calc(100%-/**/20px)}'
    )
  );

  test(
    'should preserve spacing around multiplication and division in calc() with comments',
    processCSS(
      'a{width:calc(10px /*c1*/ * 2 /*c2*/ / 4)}',
      'a{width:calc(10px * 2 / 4)}'
    )
  );

  test(
    'should preserve operator spacing in nested calc() expressions with comments',
    processCSS(
      'a{width:calc(calc(10px /*c*/ + 20px) * 2)}',
      'a{width:calc(calc(10px + 20px) * 2)}'
    )
  );

  test(
    'should preserve operator spacing in min() with nested calc() and comments',
    processCSS(
      'a{width:min(10px, calc(100% /*c*/ - 20px))}',
      'a{width:min(10px, calc(100% - 20px))}'
    )
  );

  test(
    'should preserve operator spacing in clamp() with nested expressions and comments',
    processCSS(
      'a{width:clamp(10px, /*c*/ 20px /*c*/ + 5px, 50px)}',
      'a{width:clamp(10px, 20px + 5px, 50px)}'
    )
  );

  test(
    'should preserve operator spacing in calc() when combined with var() and comments',
    processCSS(
      'a{width:calc(var(--base) /*c*/ + 10px)}',
      'a{width:calc(var(--base) + 10px)}'
    )
  );

  test(
    'should keep preserved special comments inside calc() byte-exact',
    passthroughCSS('a{width:calc(10px /*!keep*/ + 20px)}')
  );

  test(
    'should keep a plus invalid when a comment follows it and it touches the left operand',
    processCSS('a{width:calc(10px+ /*c*/20px)}', 'a{width:calc(10px+ 20px)}')
  );

  test(
    'should keep a plus invalid when a comment separates it from the right operand',
    processCSS(
      'a{width:calc(10px +/*c*/20px)}',
      'a{width:calc(10px +/**/20px)}'
    )
  );

  test(
    'should keep a plus invalid when a comment separates it from the left operand',
    processCSS('a{width:calc(10px/*c*/+ 20px)}', 'a{width:calc(10px+ 20px)}')
  );

  test(
    'should keep a minus invalid when a comment separates it from the right operand',
    processCSS(
      'a{width:calc(10px -/*c*/20px)}',
      'a{width:calc(10px -/**/20px)}'
    )
  );

  test(
    'should keep a minus invalid when a comment separates it from the left operand',
    processCSS(
      'a{width:calc(10px/*c*/- 20px)}',
      'a{width:calc(10px/**/- 20px)}'
    )
  );

  test(
    'should keep a plus invalid in nested calc() inside min()',
    processCSS(
      'a{width:min(10px, calc(100%+ /*c*/20px))}',
      'a{width:min(10px, calc(100%+ 20px))}'
    )
  );

  // The function name is spelled with an escape, which changes nothing here.
  test(
    'should keep a plus invalid when the math function name is spelled with escapes',
    processCSS(
      'a{width:c\\61 lc(10px+ /*c*/20px)}',
      'a{width:c\\61 lc(10px+ 20px)}'
    )
  );

  test(
    'should pass through a kept comment before a plus after a parenthesized group',
    passthroughCSS('a{width:calc((1px + 2px)/*!k*/+ 3px)}')
  );

  test(
    'should keep a plus invalid when a comment after a parenthesized group goes',
    processCSS(
      'a{width:calc((1px + 2px)/*c*/+ 3px)}',
      'a{width:calc((1px + 2px)+ 3px)}'
    )
  );

  test(
    'should pass through a kept comment before a plus after a nested parenthesized group',
    passthroughCSS('a{width:calc(calc((1px + 2px))/*!k*/+ 3px)}')
  );

  test(
    'should keep a plus invalid in calc-size()',
    processCSS(
      'a{width:calc-size(auto/*c*/+ 10px)}',
      'a{width:calc-size(auto+ 10px)}'
    )
  );

  test(
    'should keep a plus invalid in progress()',
    processCSS(
      'a{line-height:progress(1/*c*/+ 0.5, 0, 1)}',
      'a{line-height:progress(1+ 0.5, 0, 1)}'
    )
  );

  test(
    'should keep a plus invalid in random()',
    processCSS(
      'a{width:random(--x, 1/*c*/+ 2, 10)}',
      'a{width:random(--x, 1+ 2, 10)}'
    )
  );

  test(
    'should keep a plus invalid in calc-mix()',
    processCSS(
      'a{width:calc-mix(1px/*c*/+ 2px, 3px + 4px)}',
      'a{width:calc-mix(1px+ 2px, 3px + 4px)}'
    )
  );
});
